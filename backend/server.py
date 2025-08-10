from fastapi import FastAPI, APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime
import asyncio
import subprocess
import json
import socket
import hashlib
import requests
import dns.resolver
import whois as python_whois
import re
import base64
import threading
import time
from urllib.parse import urljoin, urlparse
import ssl
import concurrent.futures
from io import BytesIO
import zipfile

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'hacknest_db')]

# Create the main app without a prefix
app = FastAPI(title="HackNest - Automated Penetration Testing Wizard", version="2.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# WebSocket manager for real-time updates
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except:
                pass

manager = ConnectionManager()

# Enhanced Pydantic Models for Wizard
class WizardTarget(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    target: str  # IP or domain
    name: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    workflow_status: str = "initialized"  # initialized, recon_complete, analysis_complete, etc.

class WizardSession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    target_info: WizardTarget
    current_step: int = 1
    recon_data: Optional[Dict[str, Any]] = {}
    analysis_data: Optional[Dict[str, Any]] = {}
    web_testing_data: Optional[Dict[str, Any]] = {}
    suggestions: List[Dict[str, Any]] = []
    completed_steps: List[str] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)

class AutomatedReconRequest(BaseModel):
    target: str
    deep_scan: bool = True
    web_discovery: bool = True

class QuickActionRequest(BaseModel):
    session_id: str
    action_type: str  # sql_test, xss_test, port_scan_deep, etc.
    target_data: Dict[str, Any]

# Core Automated Penetration Testing Functions

async def automated_reconnaissance(target: str, deep_scan: bool = True):
    """Comprehensive automated reconnaissance"""
    results = {
        "target": target,
        "timestamp": datetime.utcnow().isoformat(),
        "dns": {},
        "whois": {},
        "ports": [],
        "web_services": [],
        "suggestions": []
    }
    
    await manager.broadcast(f"🔍 Starting automated reconnaissance on {target}")
    
    try:
        # Step 1: DNS Reconnaissance
        await manager.broadcast(f"📡 Running DNS enumeration...")
        dns_data = await dns_enumeration(target)
        results["dns"] = dns_data
        
        # Step 2: WHOIS Lookup
        await manager.broadcast(f"📋 Performing WHOIS lookup...")
        whois_data = await whois_lookup(target)
        results["whois"] = whois_data
        
        # Step 3: Port Scanning
        await manager.broadcast(f"🔍 Scanning common ports...")
        port_results = await port_scan_tcp(target, "21,22,23,25,53,80,110,135,139,143,443,993,995,1723,3306,3389,5432,5900,8080,8443")
        results["ports"] = port_results
        
        # Step 4: Web Service Discovery
        web_services = []
        if isinstance(port_results, list):
            for port_info in port_results:
                if port_info.get("status") == "open" and port_info.get("port") in [80, 443, 8080, 8443]:
                    protocol = "https" if port_info.get("port") in [443, 8443] else "http"
                    web_url = f"{protocol}://{target}:{port_info.get('port')}"
                    
                    # Quick web discovery
                    web_info = await quick_web_discovery(web_url)
                    if web_info:
                        web_services.append({
                            "url": web_url,
                            "port": port_info.get("port"),
                            "info": web_info
                        })
        
        results["web_services"] = web_services
        
        # Step 5: Generate Smart Suggestions
        suggestions = await generate_smart_suggestions(results)
        results["suggestions"] = suggestions
        
        await manager.broadcast(f"✅ Automated reconnaissance completed on {target}")
        
        return results
        
    except Exception as e:
        await manager.broadcast(f"❌ Error in reconnaissance: {str(e)}")
        results["error"] = str(e)
        return results

async def quick_web_discovery(url: str):
    """Quick web application discovery"""
    try:
        # Test basic connectivity and grab headers
        response = requests.get(url, timeout=5, verify=False, allow_redirects=True)
        
        info = {
            "status_code": response.status_code,
            "server": response.headers.get("Server", "Unknown"),
            "title": "",
            "technologies": [],
            "forms": 0,
            "interesting_paths": []
        }
        
        # Extract page title
        title_match = re.search(r'<title[^>]*>([^<]+)</title>', response.text, re.IGNORECASE)
        if title_match:
            info["title"] = title_match.group(1).strip()
        
        # Detect technologies
        tech_signatures = {
            "WordPress": [r"wp-content", r"wp-includes"],
            "Drupal": [r"sites/default", r"drupal"],
            "Joomla": [r"joomla", r"jos_"],
            "PHP": [r"\.php", r"PHPSESSID"],
            "ASP.NET": [r"__VIEWSTATE", r"aspx"],
            "Apache": [r"apache"],
            "Nginx": [r"nginx"]
        }
        
        for tech, patterns in tech_signatures.items():
            for pattern in patterns:
                if re.search(pattern, response.text, re.IGNORECASE) or re.search(pattern, str(response.headers), re.IGNORECASE):
                    info["technologies"].append(tech)
                    break
        
        # Count forms (potential attack vectors)
        info["forms"] = len(re.findall(r'<form[^>]*>', response.text, re.IGNORECASE))
        
        return info
        
    except Exception as e:
        return {"error": str(e)}

async def generate_smart_suggestions(recon_data: Dict[str, Any]):
    """Generate intelligent next-step suggestions based on reconnaissance"""
    suggestions = []
    
    try:
        target = recon_data.get("target", "")
        ports = recon_data.get("ports", [])
        web_services = recon_data.get("web_services", [])
        
        # Port-based suggestions
        if isinstance(ports, list):
            for port_info in ports:
                port = port_info.get("port")
                service = port_info.get("service", "")
                
                if port == 22:
                    suggestions.append({
                        "type": "ssh_attack",
                        "title": "SSH Brute Force Attack",
                        "description": f"SSH service detected on port 22. Consider brute force attack.",
                        "priority": "medium",
                        "action": "ssh_brute",
                        "data": {"target": target, "port": 22}
                    })
                
                elif port in [80, 443, 8080, 8443]:
                    suggestions.append({
                        "type": "web_testing",
                        "title": "Web Application Testing",
                        "description": f"Web server detected on port {port}. Run comprehensive web tests.",
                        "priority": "high",
                        "action": "web_test_suite",
                        "data": {"target": target, "port": port}
                    })
                
                elif port == 3306:
                    suggestions.append({
                        "type": "database_attack",
                        "title": "MySQL Database Testing",
                        "description": "MySQL database detected. Consider database attacks.",
                        "priority": "high",
                        "action": "mysql_attack",
                        "data": {"target": target, "port": 3306}
                    })
        
        # Web service-based suggestions
        for web_service in web_services:
            url = web_service.get("url", "")
            info = web_service.get("info", {})
            
            if info.get("forms", 0) > 0:
                suggestions.append({
                    "type": "form_testing",
                    "title": "Form-based Attacks",
                    "description": f"Found {info['forms']} forms. Test for SQL injection and XSS.",
                    "priority": "high",
                    "action": "form_attacks",
                    "data": {"url": url, "forms": info["forms"]}
                })
            
            technologies = info.get("technologies", [])
            if "WordPress" in technologies:
                suggestions.append({
                    "type": "wordpress_scan",
                    "title": "WordPress Security Scan",
                    "description": "WordPress detected. Run WordPress-specific attacks.",
                    "priority": "high",
                    "action": "wordpress_attack",
                    "data": {"url": url}
                })
            
            if "PHP" in technologies:
                suggestions.append({
                    "type": "php_attacks",
                    "title": "PHP Vulnerability Scan",
                    "description": "PHP application detected. Test for PHP-specific vulnerabilities.",
                    "priority": "medium",
                    "action": "php_attacks",
                    "data": {"url": url}
                })
        
        # Always suggest directory enumeration for web services
        if web_services:
            suggestions.append({
                "type": "directory_enum",
                "title": "Directory Enumeration",
                "description": "Enumerate directories and files on web servers.",
                "priority": "medium",
                "action": "directory_enum",
                "data": {"urls": [ws["url"] for ws in web_services]}
            })
        
        return suggestions
        
    except Exception as e:
        return [{"type": "error", "description": f"Error generating suggestions: {str(e)}"}]

async def execute_quick_action(action_type: str, target_data: Dict[str, Any]):
    """Execute automated quick actions based on reconnaissance results"""
    
    results = {
        "action": action_type,
        "timestamp": datetime.utcnow().isoformat(),
        "results": {},
        "success": False
    }
    
    try:
        if action_type == "web_test_suite":
            # Comprehensive web testing
            url = f"http://{target_data['target']}:{target_data['port']}"
            
            await manager.broadcast(f"🌐 Running web test suite on {url}")
            
            # SQL Injection Test
            sql_results = await sql_injection_test(url, {"id": "1", "user": "admin"})
            
            # XSS Test  
            xss_results = await xss_test(url, {"search": "test", "comment": "test"})
            
            # Directory Enumeration
            dir_results = await directory_enumeration(url)
            
            results["results"] = {
                "sql_injection": sql_results,
                "xss": xss_results,
                "directory_enum": dir_results
            }
            results["success"] = True
            
        elif action_type == "form_attacks":
            # Form-based attack testing
            url = target_data.get("url")
            await manager.broadcast(f"📝 Testing forms on {url}")
            
            # Test common form parameters
            common_params = {
                "username": "admin", "password": "password",
                "email": "test@test.com", "search": "test",
                "id": "1", "page": "1"
            }
            
            sql_results = await sql_injection_test(url, common_params)
            xss_results = await xss_test(url, common_params)
            
            results["results"] = {
                "sql_injection": sql_results,
                "xss": xss_results
            }
            results["success"] = True
            
        elif action_type == "directory_enum":
            # Directory enumeration on multiple URLs
            urls = target_data.get("urls", [])
            await manager.broadcast(f"📁 Enumerating directories on {len(urls)} URLs")
            
            dir_results = []
            for url in urls:
                result = await directory_enumeration(url)
                dir_results.append({"url": url, "result": result})
            
            results["results"] = {"directory_enumeration": dir_results}
            results["success"] = True
            
        elif action_type == "wordpress_attack":
            # WordPress-specific attacks
            url = target_data.get("url")
            await manager.broadcast(f"🔓 Running WordPress attacks on {url}")
            
            # Test common WordPress vulnerabilities
            wp_results = await wordpress_security_test(url)
            
            results["results"] = {"wordpress_scan": wp_results}
            results["success"] = True
            
        elif action_type == "deep_port_scan":
            # Deep port scanning
            target = target_data.get("target")
            await manager.broadcast(f"🔍 Running deep port scan on {target}")
            
            port_results = await port_scan_tcp(target, "1-65535")
            
            results["results"] = {"port_scan": port_results}
            results["success"] = True
            
        return results
        
    except Exception as e:
        results["error"] = str(e)
        await manager.broadcast(f"❌ Error in {action_type}: {str(e)}")
        return results

async def wordpress_security_test(url: str):
    """WordPress-specific security testing"""
    results = {"url": url, "vulnerabilities": [], "info": {}}
    
    try:
        # Test common WordPress paths
        wp_paths = [
            "/wp-admin/", "/wp-login.php", "/wp-config.php.bak",
            "/wp-content/uploads/", "/xmlrpc.php", "/readme.html"
        ]
        
        for path in wp_paths:
            test_url = urljoin(url, path)
            try:
                response = requests.get(test_url, timeout=3)
                if response.status_code == 200:
                    results["vulnerabilities"].append({
                        "type": "accessible_path",
                        "path": path,
                        "status": response.status_code,
                        "risk": "medium" if path in ["/wp-admin/", "/xmlrpc.php"] else "low"
                    })
            except:
                pass
        
        # Test for user enumeration
        enum_url = urljoin(url, "/?author=1")
        try:
            response = requests.get(enum_url, timeout=3)
            if "author" in response.text.lower():
                results["vulnerabilities"].append({
                    "type": "user_enumeration",
                    "description": "User enumeration possible via author parameter",
                    "risk": "medium"
                })
        except:
            pass
            
        return results
        
    except Exception as e:
        return {"error": str(e)}

# All previous functions remain the same (dns_enumeration, whois_lookup, port_scan_tcp, etc.)
# [Previous functions from the original server.py would go here - omitted for brevity]

# Network Reconnaissance (keeping existing functions)
async def port_scan_tcp(target: str, ports: str):
    """Async TCP port scanning"""
    results = []
    try:
        # Parse port range
        if '-' in ports and len(ports.split('-')) == 2:
            start, end = map(int, ports.split('-'))
            port_range = range(start, min(end + 1, start + 200))  # Limit range
        elif ',' in ports:
            port_range = [int(p.strip()) for p in ports.split(',')]
        else:
            port_range = [int(ports)]
        
        async def scan_port(port):
            try:
                reader, writer = await asyncio.wait_for(
                    asyncio.open_connection(target, port),
                    timeout=1.0
                )
                writer.close()
                await writer.wait_closed()
                return {"port": port, "status": "open", "service": await get_service_name(port)}
            except:
                return None
        
        # Concurrent scanning
        tasks = [scan_port(port) for port in list(port_range)]
        task_results = await asyncio.gather(*tasks)
        results = [r for r in task_results if r and r["status"] == "open"]
        
        return results
        
    except Exception as e:
        return {"error": str(e)}

async def get_service_name(port):
    """Get service name for port"""
    common_ports = {
        21: "FTP", 22: "SSH", 23: "Telnet", 25: "SMTP", 53: "DNS",
        80: "HTTP", 110: "POP3", 143: "IMAP", 443: "HTTPS", 993: "IMAPS",
        995: "POP3S", 3306: "MySQL", 5432: "PostgreSQL", 6379: "Redis",
        27017: "MongoDB", 3389: "RDP", 5900: "VNC", 8080: "HTTP-Alt", 8443: "HTTPS-Alt"
    }
    return common_ports.get(port, "Unknown")

async def dns_enumeration(domain: str):
    """DNS reconnaissance and subdomain enumeration"""
    results = {"domain": domain, "records": {}, "subdomains": []}
    
    try:
        # DNS record types
        record_types = ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME']
        
        for record_type in record_types:
            try:
                answers = dns.resolver.resolve(domain, record_type)
                results["records"][record_type] = [str(rdata) for rdata in answers]
            except:
                results["records"][record_type] = []
        
        # Common subdomain enumeration
        common_subs = ['www', 'mail', 'ftp', 'admin', 'api', 'dev', 'test', 'staging', 'blog', 'shop', 'vpn']
        for sub in common_subs:
            try:
                full_domain = f"{sub}.{domain}"
                dns.resolver.resolve(full_domain, 'A')
                results["subdomains"].append(full_domain)
            except:
                pass
                
        return results
        
    except Exception as e:
        return {"error": str(e)}

async def whois_lookup(domain: str):
    """WHOIS information gathering"""
    try:
        w = python_whois.whois(domain)
        return {
            "domain": domain,
            "registrar": w.registrar,
            "creation_date": str(w.creation_date) if w.creation_date else None,
            "expiration_date": str(w.expiration_date) if w.expiration_date else None,
            "name_servers": w.name_servers,
            "emails": w.emails
        }
    except Exception as e:
        return {"error": str(e)}

# Web Application Testing (keeping existing functions)
async def sql_injection_test(url: str, parameters: Dict[str, str]):
    """Basic SQL injection testing"""
    results = {"url": url, "vulnerable": False, "findings": []}
    
    sql_payloads = [
        "' OR '1'='1", "' OR '1'='1' --", "' OR '1'='1' /*",
        "admin'--", "admin'/*", "' OR 1=1--", "' UNION SELECT NULL--"
    ]
    
    try:
        for param_name, param_value in parameters.items():
            for payload in sql_payloads:
                test_params = parameters.copy()
                test_params[param_name] = payload
                
                response = requests.get(url, params=test_params, timeout=5)
                
                # Check for SQL error messages
                error_patterns = [
                    r"SQL syntax.*MySQL", r"Warning.*mysql_.*", r"valid MySQL result",
                    r"PostgreSQL.*ERROR", r"Warning.*pg_.*", r"valid PostgreSQL result",
                    r"SQLite.*error", r"sqlite3.OperationalError"
                ]
                
                for pattern in error_patterns:
                    if re.search(pattern, response.text, re.IGNORECASE):
                        results["vulnerable"] = True
                        results["findings"].append({
                            "parameter": param_name,
                            "payload": payload,
                            "evidence": "SQL error detected"
                        })
                        break
                        
    except Exception as e:
        results["error"] = str(e)
    
    return results

async def xss_test(url: str, parameters: Dict[str, str]):
    """Basic XSS testing"""
    results = {"url": url, "vulnerable": False, "findings": []}
    
    xss_payloads = [
        "<script>alert('XSS')</script>",
        "<img src=x onerror=alert('XSS')>",
        "javascript:alert('XSS')",
        "<svg onload=alert('XSS')>",
        "';alert('XSS');//"
    ]
    
    try:
        for param_name, param_value in parameters.items():
            for payload in xss_payloads:
                test_params = parameters.copy()
                test_params[param_name] = payload
                
                response = requests.get(url, params=test_params, timeout=5)
                
                if payload in response.text:
                    results["vulnerable"] = True
                    results["findings"].append({
                        "parameter": param_name,
                        "payload": payload,
                        "evidence": "Payload reflected in response"
                    })
                    
    except Exception as e:
        results["error"] = str(e)
    
    return results

async def directory_enumeration(url: str):
    """Directory and file enumeration"""
    results = {"url": url, "found": []}
    
    common_dirs = [
        "admin", "administrator", "api", "backup", "config", "css", "dev",
        "images", "js", "login", "panel", "private", "test", "uploads", "wp-admin"
    ]
    
    common_files = [
        "robots.txt", "sitemap.xml", ".htaccess", "web.config", "crossdomain.xml",
        "phpinfo.php", "config.php", "backup.sql", "database.sql"
    ]
    
    try:
        # Check directories
        for directory in common_dirs:
            test_url = urljoin(url, directory + "/")
            try:
                response = requests.get(test_url, timeout=3)
                if response.status_code == 200:
                    results["found"].append({
                        "type": "directory",
                        "path": directory + "/",
                        "status_code": response.status_code,
                        "size": len(response.content)
                    })
            except:
                pass
        
        # Check files
        for file in common_files:
            test_url = urljoin(url, file)
            try:
                response = requests.get(test_url, timeout=3)
                if response.status_code == 200:
                    results["found"].append({
                        "type": "file",
                        "path": file,
                        "status_code": response.status_code,
                        "size": len(response.content)
                    })
            except:
                pass
                
    except Exception as e:
        results["error"] = str(e)
    
    return results

# API Routes

# WebSocket endpoint for real-time updates
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            await manager.send_personal_message(f"Message received: {data}", websocket)
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# Basic Routes
@api_router.get("/")
async def root():
    return {"message": "HackNest Wizard API - Automated Penetration Testing", "version": "2.0.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}

# Wizard Session Management
@api_router.post("/wizard/start", response_model=WizardSession)
async def start_wizard_session(target_info: WizardTarget):
    session = WizardSession(target_info=target_info)
    await db.wizard_sessions.insert_one(session.dict())
    return session

@api_router.get("/wizard/session/{session_id}", response_model=WizardSession)
async def get_wizard_session(session_id: str):
    session = await db.wizard_sessions.find_one({"id": session_id})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return WizardSession(**session)

@api_router.put("/wizard/session/{session_id}")
async def update_wizard_session(session_id: str, updates: Dict[str, Any]):
    result = await db.wizard_sessions.update_one(
        {"id": session_id},
        {"$set": updates}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"message": "Session updated successfully"}

# Automated Reconnaissance
@api_router.post("/wizard/recon")
async def run_automated_reconnaissance(request: AutomatedReconRequest):
    results = await automated_reconnaissance(request.target, request.deep_scan)
    return results

# Quick Actions
@api_router.post("/wizard/quick-action")
async def execute_quick_action_endpoint(request: QuickActionRequest):
    results = await execute_quick_action(request.action_type, request.target_data)
    
    # Update session with results
    await db.wizard_sessions.update_one(
        {"id": request.session_id},
        {"$push": {"completed_steps": request.action_type}}
    )
    
    return results

# Get all wizard sessions
@api_router.get("/wizard/sessions")
async def get_all_sessions():
    sessions = await db.wizard_sessions.find().sort("created_at", -1).to_list(50)
    return [WizardSession(**session) for session in sessions]

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()