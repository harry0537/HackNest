#!/usr/bin/env python3
"""
HackNest Wizard Backend API Testing Suite
Tests all automated penetration testing endpoints and functionality
"""

import requests
import json
import sys
import time
from datetime import datetime
import uuid

class HackNestWizardTester:
    def __init__(self, base_url="https://ea07e5b7-b07f-494f-a6e1-74f1e76b15aa.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.session_id = None
        
    def log(self, message, level="INFO"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")
        
    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if not endpoint.startswith('http') else endpoint
        if headers is None:
            headers = {'Content-Type': 'application/json'}
            
        self.tests_run += 1
        self.log(f"🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
                
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}", "PASS")
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}", "FAIL")
                self.log(f"Response: {response.text[:200]}...", "DEBUG")
                return False, {}
                
        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}", "FAIL")
            return False, {}
    
    def test_basic_endpoints(self):
        """Test basic API endpoints"""
        self.log("=" * 60)
        self.log("TESTING BASIC ENDPOINTS")
        self.log("=" * 60)
        
        # Test root endpoint
        success, response = self.run_test(
            "API Root",
            "GET", 
            "",
            200
        )
        
        # Test health check
        success, response = self.run_test(
            "Health Check",
            "GET",
            "health", 
            200
        )
        
        return True
    
    def test_wizard_session_management(self):
        """Test wizard session creation and management"""
        self.log("=" * 60)
        self.log("TESTING WIZARD SESSION MANAGEMENT")
        self.log("=" * 60)
        
        # Create a new wizard session
        target_data = {
            "target": "testphp.vulnweb.com",
            "name": "Test Target for Automated Testing"
        }
        
        success, response = self.run_test(
            "Create Wizard Session",
            "POST",
            "wizard/start",
            200,
            data=target_data
        )
        
        if success and 'id' in response:
            self.session_id = response['id']
            self.log(f"✅ Session created with ID: {self.session_id}")
            
            # Test getting the session
            success, session_data = self.run_test(
                "Get Wizard Session",
                "GET",
                f"wizard/session/{self.session_id}",
                200
            )
            
            if success:
                self.log(f"✅ Session retrieved successfully")
                
            # Test updating the session
            update_data = {
                "current_step": 2,
                "workflow_status": "recon_started"
            }
            
            success, _ = self.run_test(
                "Update Wizard Session",
                "PUT",
                f"wizard/session/{self.session_id}",
                200,
                data=update_data
            )
            
            return True
        else:
            self.log("❌ Failed to create wizard session")
            return False
    
    def test_automated_reconnaissance(self):
        """Test automated reconnaissance functionality"""
        self.log("=" * 60)
        self.log("TESTING AUTOMATED RECONNAISSANCE")
        self.log("=" * 60)
        
        recon_request = {
            "target": "testphp.vulnweb.com",
            "deep_scan": True,
            "web_discovery": True
        }
        
        success, response = self.run_test(
            "Automated Reconnaissance",
            "POST",
            "wizard/recon",
            200,
            data=recon_request
        )
        
        if success:
            self.log("✅ Reconnaissance completed successfully")
            
            # Validate response structure
            required_fields = ['target', 'timestamp', 'dns', 'whois', 'ports', 'web_services', 'suggestions']
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                self.log(f"⚠️  Missing fields in reconnaissance response: {missing_fields}")
            else:
                self.log("✅ All required fields present in reconnaissance response")
                
            # Log some key findings
            if 'ports' in response and isinstance(response['ports'], list):
                self.log(f"📊 Found {len(response['ports'])} open ports")
                
            if 'web_services' in response and isinstance(response['web_services'], list):
                self.log(f"🌐 Found {len(response['web_services'])} web services")
                
            if 'suggestions' in response and isinstance(response['suggestions'], list):
                self.log(f"🧠 Generated {len(response['suggestions'])} smart suggestions")
                
            return response
        else:
            self.log("❌ Reconnaissance failed")
            return None
    
    def test_quick_actions(self, recon_data=None):
        """Test quick action execution"""
        self.log("=" * 60)
        self.log("TESTING QUICK ACTIONS")
        self.log("=" * 60)
        
        if not self.session_id:
            self.log("❌ No session ID available for quick actions")
            return False
            
        # Test web test suite action
        web_action_data = {
            "session_id": self.session_id,
            "action_type": "web_test_suite",
            "target_data": {
                "target": "testphp.vulnweb.com",
                "port": 80
            }
        }
        
        success, response = self.run_test(
            "Web Test Suite Action",
            "POST",
            "wizard/quick-action",
            200,
            data=web_action_data
        )
        
        if success:
            self.log("✅ Web test suite executed successfully")
            
            # Check if results contain expected structure
            if 'results' in response:
                results = response['results']
                if 'sql_injection' in results:
                    sql_result = results['sql_injection']
                    self.log(f"🔍 SQL Injection Test - Vulnerable: {sql_result.get('vulnerable', False)}")
                    
                if 'xss' in results:
                    xss_result = results['xss']
                    self.log(f"🔍 XSS Test - Vulnerable: {xss_result.get('vulnerable', False)}")
                    
                if 'directory_enum' in results:
                    dir_result = results['directory_enum']
                    found_items = len(dir_result.get('found', []))
                    self.log(f"📁 Directory Enumeration - Found {found_items} items")
        
        # Test form attacks if we have suggestions from recon
        if recon_data and 'suggestions' in recon_data:
            form_suggestions = [s for s in recon_data['suggestions'] if s.get('type') == 'form_testing']
            
            if form_suggestions:
                form_action_data = {
                    "session_id": self.session_id,
                    "action_type": "form_attacks",
                    "target_data": form_suggestions[0].get('data', {})
                }
                
                success, response = self.run_test(
                    "Form Attacks Action",
                    "POST",
                    "wizard/quick-action",
                    200,
                    data=form_action_data
                )
                
                if success:
                    self.log("✅ Form attacks executed successfully")
        
        return True
    
    def test_session_listing(self):
        """Test getting all wizard sessions"""
        self.log("=" * 60)
        self.log("TESTING SESSION LISTING")
        self.log("=" * 60)
        
        success, response = self.run_test(
            "Get All Sessions",
            "GET",
            "wizard/sessions",
            200
        )
        
        if success:
            if isinstance(response, list):
                self.log(f"✅ Retrieved {len(response)} sessions")
                return True
            else:
                self.log("⚠️  Sessions response is not a list")
                return False
        else:
            self.log("❌ Failed to retrieve sessions")
            return False
    
    def test_error_handling(self):
        """Test error handling scenarios"""
        self.log("=" * 60)
        self.log("TESTING ERROR HANDLING")
        self.log("=" * 60)
        
        # Test invalid session ID
        success, response = self.run_test(
            "Invalid Session ID",
            "GET",
            "wizard/session/invalid-session-id",
            404
        )
        
        # Test invalid reconnaissance target
        invalid_recon = {
            "target": "",
            "deep_scan": True,
            "web_discovery": True
        }
        
        # This might return 200 with error in response or 400/422
        success, response = self.run_test(
            "Invalid Reconnaissance Target",
            "POST",
            "wizard/recon",
            [200, 400, 422],  # Accept multiple status codes
            data=invalid_recon
        )
        
        return True
    
    def run_comprehensive_test(self):
        """Run all tests in sequence"""
        start_time = time.time()
        self.log("🚀 Starting HackNest Wizard Backend Testing Suite")
        self.log(f"🎯 Target API: {self.api_url}")
        
        try:
            # Basic endpoint tests
            self.test_basic_endpoints()
            
            # Session management tests
            session_success = self.test_wizard_session_management()
            
            # Reconnaissance tests
            recon_data = self.test_automated_reconnaissance()
            
            # Quick action tests
            if session_success:
                self.test_quick_actions(recon_data)
            
            # Session listing tests
            self.test_session_listing()
            
            # Error handling tests
            self.test_error_handling()
            
        except Exception as e:
            self.log(f"❌ Critical error during testing: {str(e)}", "ERROR")
        
        # Final results
        end_time = time.time()
        duration = end_time - start_time
        
        self.log("=" * 60)
        self.log("FINAL TEST RESULTS")
        self.log("=" * 60)
        self.log(f"📊 Tests Run: {self.tests_run}")
        self.log(f"✅ Tests Passed: {self.tests_passed}")
        self.log(f"❌ Tests Failed: {self.tests_run - self.tests_passed}")
        self.log(f"📈 Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        self.log(f"⏱️  Duration: {duration:.2f} seconds")
        
        if self.tests_passed == self.tests_run:
            self.log("🎉 ALL TESTS PASSED! Backend is working correctly.")
            return 0
        else:
            self.log("⚠️  Some tests failed. Check the logs above for details.")
            return 1

def main():
    """Main test execution"""
    tester = HackNestWizardTester()
    return tester.run_comprehensive_test()

if __name__ == "__main__":
    sys.exit(main())