import React, { useState, useEffect, useRef } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// WebSocket hook for real-time updates
const useWebSocket = () => {
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    const wsUrl = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');
    const ws = new WebSocket(`${wsUrl}/ws`);
    
    ws.onopen = () => {
      console.log('WebSocket connected');
      setSocket(ws);
    };
    
    ws.onmessage = (event) => {
      setMessages(prev => [...prev.slice(-9), event.data]);
    };
    
    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setSocket(null);
    };
    
    return () => ws.close();
  }, []);

  return { socket, messages };
};

// Navigation Component
const Navigation = ({ currentView, setCurrentView }) => {
  const navItems = [
    { id: 'dashboard', name: 'Dashboard', icon: '🏠' },
    { id: 'targets', name: 'Target Management', icon: '🎯' },
    { id: 'recon', name: 'Reconnaissance', icon: '🔍' },
    { id: 'webscan', name: 'Web Testing', icon: '🌐' },
    { id: 'passwords', name: 'Password Tools', icon: '🔐' },
    { id: 'payloads', name: 'Payload Generator', icon: '⚔️' },
    { id: 'results', name: 'Scan Results', icon: '📊' }
  ];

  return (
    <nav className="bg-gray-900 text-white w-64 min-h-screen p-4">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-red-400">HackNest</h1>
        <p className="text-gray-400 text-sm">Penetration Testing Platform</p>
      </div>
      
      <ul className="space-y-2">
        {navItems.map(item => (
          <li key={item.id}>
            <button
              onClick={() => setCurrentView(item.id)}
              className={`w-full text-left p-3 rounded-lg transition-all duration-200 flex items-center space-x-3 ${
                currentView === item.id 
                  ? 'bg-red-600 text-white' 
                  : 'hover:bg-gray-800 text-gray-300'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span>{item.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
};

// Dashboard Component
const Dashboard = ({ messages }) => {
  const [stats, setStats] = useState({
    targets: 0,
    scans: 0,
    vulnerabilities: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [targetsRes, resultsRes] = await Promise.all([
          axios.get(`${API}/targets`),
          axios.get(`${API}/results`)
        ]);
        
        setStats({
          targets: targetsRes.data.length,
          scans: resultsRes.data.length,
          vulnerabilities: resultsRes.data.filter(r => r.result.vulnerable).length
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    };
    
    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-red-600 to-red-800 text-white p-8 rounded-xl">
        <h2 className="text-3xl font-bold mb-2">HackNest Dashboard</h2>
        <p className="text-red-100">Comprehensive Penetration Testing Platform</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-blue-500">
          <div className="flex items-center">
            <div className="text-blue-500 text-3xl mr-4">🎯</div>
            <div>
              <h3 className="text-2xl font-bold text-gray-800">{stats.targets}</h3>
              <p className="text-gray-600">Active Targets</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-green-500">
          <div className="flex items-center">
            <div className="text-green-500 text-3xl mr-4">📊</div>
            <div>
              <h3 className="text-2xl font-bold text-gray-800">{stats.scans}</h3>
              <p className="text-gray-600">Total Scans</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-red-500">
          <div className="flex items-center">
            <div className="text-red-500 text-3xl mr-4">⚠️</div>
            <div>
              <h3 className="text-2xl font-bold text-gray-800">{stats.vulnerabilities}</h3>
              <p className="text-gray-600">Vulnerabilities</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-lg">
        <h3 className="text-xl font-bold mb-4 text-gray-800">Real-time Activity Feed</h3>
        <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm max-h-64 overflow-y-auto">
          {messages.length > 0 ? (
            messages.map((msg, index) => (
              <div key={index} className="mb-1">
                <span className="text-gray-500">[{new Date().toLocaleTimeString()}]</span> {msg}
              </div>
            ))
          ) : (
            <div className="text-gray-500">Waiting for activity...</div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <h3 className="text-xl font-bold mb-4 text-gray-800">Quick Tools</h3>
          <div className="space-y-3">
            <div className="p-3 bg-red-50 rounded-lg border border-red-200">
              <h4 className="font-semibold text-red-800">Network Scanner</h4>
              <p className="text-sm text-red-600">TCP/UDP port scanning with service detection</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <h4 className="font-semibold text-blue-800">Web Application Tests</h4>
              <p className="text-sm text-blue-600">SQL injection, XSS, and directory enumeration</p>
            </div>
            <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
              <h4 className="font-semibold text-purple-800">Hash Cracking</h4>
              <p className="text-sm text-purple-600">Multi-format hash identification and cracking</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-lg">
          <h3 className="text-xl font-bold mb-4 text-gray-800">Recent Features</h3>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
              <span className="text-sm">Real-time WebSocket updates</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
              <span className="text-sm">Advanced payload generation</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
              <span className="text-sm">Comprehensive OSINT tools</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
              <span className="text-sm">Multi-target management</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Target Management Component
const TargetManagement = () => {
  const [targets, setTargets] = useState([]);
  const [newTarget, setNewTarget] = useState({ name: '', url: '', description: '' });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchTargets();
  }, []);

  const fetchTargets = async () => {
    try {
      const response = await axios.get(`${API}/targets`);
      setTargets(response.data);
    } catch (error) {
      console.error('Error fetching targets:', error);
    }
  };

  const createTarget = async () => {
    try {
      await axios.post(`${API}/targets`, newTarget);
      setNewTarget({ name: '', url: '', description: '' });
      setShowForm(false);
      fetchTargets();
    } catch (error) {
      console.error('Error creating target:', error);
    }
  };

  const deleteTarget = async (targetId) => {
    try {
      await axios.delete(`${API}/targets/${targetId}`);
      fetchTargets();
    } catch (error) {
      console.error('Error deleting target:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Target Management</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
        >
          {showForm ? 'Cancel' : '+ Add Target'}
        </button>
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <h3 className="text-lg font-semibold mb-4">Add New Target</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Target Name"
              value={newTarget.name}
              onChange={(e) => setNewTarget({...newTarget, name: e.target.value})}
              className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
            <input
              type="text"
              placeholder="URL/IP Address"
              value={newTarget.url}
              onChange={(e) => setNewTarget({...newTarget, url: e.target.value})}
              className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
            <textarea
              placeholder="Description"
              value={newTarget.description}
              onChange={(e) => setNewTarget({...newTarget, description: e.target.value})}
              className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent md:col-span-2"
              rows="3"
            />
          </div>
          <button
            onClick={createTarget}
            className="mt-4 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            Create Target
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {targets.map(target => (
          <div key={target.id} className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-red-500">
            <div className="flex justify-between items-start mb-3">
              <h3 className="text-lg font-semibold text-gray-800">{target.name}</h3>
              <button
                onClick={() => deleteTarget(target.id)}
                className="text-red-500 hover:text-red-700 text-sm"
              >
                ✕
              </button>
            </div>
            <p className="text-blue-600 text-sm mb-2">{target.url}</p>
            <p className="text-gray-600 text-sm mb-3">{target.description}</p>
            <div className="flex justify-between items-center text-xs text-gray-500">
              <span>Status: {target.status}</span>
              <span>{new Date(target.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Reconnaissance Component
const Reconnaissance = () => {
  const [activeTab, setActiveTab] = useState('portscan');
  const [portScanData, setPortScanData] = useState({ target: '', ports: '1-1000', type: 'tcp' });
  const [portResults, setPortResults] = useState(null);
  const [dnsTarget, setDnsTarget] = useState('');
  const [dnsResults, setDnsResults] = useState(null);
  const [whoisTarget, setWhoisTarget] = useState('');
  const [whoisResults, setWhoisResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const runPortScan = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/scan/port`, portScanData);
      setPortResults(response.data);
    } catch (error) {
      console.error('Port scan error:', error);
    }
    setLoading(false);
  };

  const runDnsRecon = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/recon/dns/${dnsTarget}`);
      setDnsResults(response.data);
    } catch (error) {
      console.error('DNS recon error:', error);
    }
    setLoading(false);
  };

  const runWhoisLookup = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/recon/whois/${whoisTarget}`);
      setWhoisResults(response.data);
    } catch (error) {
      console.error('WHOIS error:', error);
    }
    setLoading(false);
  };

  const tabs = [
    { id: 'portscan', name: 'Port Scanning', icon: '🔍' },
    { id: 'dns', name: 'DNS Recon', icon: '🌐' },
    { id: 'whois', name: 'WHOIS Lookup', icon: '📋' }
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Reconnaissance Tools</h2>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                  activeTab === tab.id
                    ? 'border-red-500 text-red-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.name}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'portscan' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  type="text"
                  placeholder="Target IP/Domain"
                  value={portScanData.target}
                  onChange={(e) => setPortScanData({...portScanData, target: e.target.value})}
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                />
                <input
                  type="text"
                  placeholder="Port Range (e.g., 1-1000)"
                  value={portScanData.ports}
                  onChange={(e) => setPortScanData({...portScanData, ports: e.target.value})}
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                />
                <button
                  onClick={runPortScan}
                  disabled={loading}
                  className="bg-red-600 text-white px-4 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {loading ? 'Scanning...' : 'Start Scan'}
                </button>
              </div>

              {portResults && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-3">Port Scan Results</h3>
                  <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm max-h-96 overflow-y-auto">
                    {Array.isArray(portResults) ? (
                      portResults.map((port, index) => (
                        <div key={index} className="mb-1">
                          Port {port.port}: {port.status} - {port.service}
                        </div>
                      ))
                    ) : (
                      <div className="text-red-400">Error: {portResults.error}</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'dns' && (
            <div className="space-y-4">
              <div className="flex space-x-4">
                <input
                  type="text"
                  placeholder="Domain (e.g., example.com)"
                  value={dnsTarget}
                  onChange={(e) => setDnsTarget(e.target.value)}
                  className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                />
                <button
                  onClick={runDnsRecon}
                  disabled={loading}
                  className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {loading ? 'Scanning...' : 'DNS Recon'}
                </button>
              </div>

              {dnsResults && (
                <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-3">DNS Records</h3>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      {Object.entries(dnsResults.records || {}).map(([type, records]) => (
                        <div key={type} className="mb-2">
                          <strong>{type}:</strong>
                          <ul className="ml-4 text-sm">
                            {records.map((record, index) => (
                              <li key={index} className="text-gray-700">{record}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Subdomains</h3>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      {dnsResults.subdomains?.map((subdomain, index) => (
                        <div key={index} className="text-sm text-gray-700 mb-1">{subdomain}</div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'whois' && (
            <div className="space-y-4">
              <div className="flex space-x-4">
                <input
                  type="text"
                  placeholder="Domain (e.g., example.com)"
                  value={whoisTarget}
                  onChange={(e) => setWhoisTarget(e.target.value)}
                  className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                />
                <button
                  onClick={runWhoisLookup}
                  disabled={loading}
                  className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {loading ? 'Looking up...' : 'WHOIS Lookup'}
                </button>
              </div>

              {whoisResults && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-3">WHOIS Information</h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    {Object.entries(whoisResults).map(([key, value]) => (
                      <div key={key} className="mb-2">
                        <strong className="text-gray-700">{key.replace('_', ' ').toUpperCase()}:</strong>
                        <span className="ml-2 text-gray-600">{JSON.stringify(value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Web Testing Component
const WebTesting = () => {
  const [activeTab, setActiveTab] = useState('sql');
  const [sqlData, setSqlData] = useState({ url: '', parameters: {} });
  const [xssData, setXssData] = useState({ url: '', parameters: {} });
  const [dirUrl, setDirUrl] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const runSqlTest = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/webtest/sql`, {
        url: sqlData.url,
        test_type: 'sql_injection',
        parameters: sqlData.parameters
      });
      setResults(response.data);
    } catch (error) {
      console.error('SQL test error:', error);
    }
    setLoading(false);
  };

  const runXssTest = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/webtest/xss`, {
        url: xssData.url,
        test_type: 'xss',
        parameters: xssData.parameters
      });
      setResults(response.data);
    } catch (error) {
      console.error('XSS test error:', error);
    }
    setLoading(false);
  };

  const runDirectoryEnum = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/webtest/directory/${encodeURIComponent(dirUrl)}`);
      setResults(response.data);
    } catch (error) {
      console.error('Directory enum error:', error);
    }
    setLoading(false);
  };

  const tabs = [
    { id: 'sql', name: 'SQL Injection', icon: '💉' },
    { id: 'xss', name: 'XSS Testing', icon: '🔥' },
    { id: 'directory', name: 'Directory Enum', icon: '📁' }
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Web Application Testing</h2>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                  activeTab === tab.id
                    ? 'border-red-500 text-red-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.name}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'sql' && (
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Target URL"
                value={sqlData.url}
                onChange={(e) => setSqlData({...sqlData, url: e.target.value})}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
              />
              <textarea
                placeholder="Parameters (JSON format, e.g., {'param1': 'value1', 'param2': 'value2'})"
                value={JSON.stringify(sqlData.parameters)}
                onChange={(e) => {
                  try {
                    setSqlData({...sqlData, parameters: JSON.parse(e.target.value)});
                  } catch {}
                }}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                rows="3"
              />
              <button
                onClick={runSqlTest}
                disabled={loading}
                className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? 'Testing...' : 'Run SQL Injection Test'}
              </button>
            </div>
          )}

          {activeTab === 'xss' && (
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Target URL"
                value={xssData.url}
                onChange={(e) => setXssData({...xssData, url: e.target.value})}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
              />
              <textarea
                placeholder="Parameters (JSON format)"
                value={JSON.stringify(xssData.parameters)}
                onChange={(e) => {
                  try {
                    setXssData({...xssData, parameters: JSON.parse(e.target.value)});
                  } catch {}
                }}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                rows="3"
              />
              <button
                onClick={runXssTest}
                disabled={loading}
                className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? 'Testing...' : 'Run XSS Test'}
              </button>
            </div>
          )}

          {activeTab === 'directory' && (
            <div className="space-y-4">
              <div className="flex space-x-4">
                <input
                  type="text"
                  placeholder="Target URL (e.g., https://example.com)"
                  value={dirUrl}
                  onChange={(e) => setDirUrl(e.target.value)}
                  className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                />
                <button
                  onClick={runDirectoryEnum}
                  disabled={loading}
                  className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {loading ? 'Scanning...' : 'Enumerate'}
                </button>
              </div>
            </div>
          )}

          {results && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold mb-3">Test Results</h3>
              <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm max-h-96 overflow-y-auto">
                <pre>{JSON.stringify(results, null, 2)}</pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Password Tools Component
const PasswordTools = () => {
  const [activeTab, setActiveTab] = useState('identify');
  const [hashValue, setHashValue] = useState('');
  const [hashType, setHashType] = useState('auto');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const identifyHash = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/hash/identify`, { hash: hashValue });
      setResults(response.data);
    } catch (error) {
      console.error('Hash identification error:', error);
    }
    setLoading(false);
  };

  const crackHash = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/hash/crack`, {
        hash_value: hashValue,
        hash_type: hashType,
        wordlist: 'common'
      });
      setResults(response.data);
    } catch (error) {
      console.error('Hash cracking error:', error);
    }
    setLoading(false);
  };

  const tabs = [
    { id: 'identify', name: 'Hash Identification', icon: '🔍' },
    { id: 'crack', name: 'Hash Cracking', icon: '🔨' }
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Password & Hash Tools</h2>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                  activeTab === tab.id
                    ? 'border-red-500 text-red-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.name}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          <textarea
            placeholder="Enter hash value"
            value={hashValue}
            onChange={(e) => setHashValue(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 mb-4"
            rows="3"
          />

          {activeTab === 'identify' && (
            <button
              onClick={identifyHash}
              disabled={loading}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Identifying...' : 'Identify Hash Type'}
            </button>
          )}

          {activeTab === 'crack' && (
            <div className="space-y-4">
              <select
                value={hashType}
                onChange={(e) => setHashType(e.target.value)}
                className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
              >
                <option value="auto">Auto-detect</option>
                <option value="MD5">MD5</option>
                <option value="SHA1">SHA1</option>
                <option value="SHA256">SHA256</option>
                <option value="SHA512">SHA512</option>
              </select>
              <button
                onClick={crackHash}
                disabled={loading}
                className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? 'Cracking...' : 'Crack Hash'}
              </button>
            </div>
          )}

          {results && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold mb-3">Results</h3>
              <div className="bg-gray-50 p-4 rounded-lg">
                <pre className="text-sm">{JSON.stringify(results, null, 2)}</pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Payload Generator Component
const PayloadGenerator = () => {
  const [shellType, setShellType] = useState('bash');
  const [lhost, setLhost] = useState('');
  const [lport, setLport] = useState('4444');
  const [payload, setPayload] = useState(null);

  const generatePayload = async () => {
    try {
      const response = await axios.post(`${API}/payload/reverse-shell`, {
        shell_type: shellType,
        lhost: lhost,
        lport: parseInt(lport)
      });
      setPayload(response.data);
    } catch (error) {
      console.error('Payload generation error:', error);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Payload Generator</h2>

      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-semibold mb-4">Reverse Shell Generator</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <select
            value={shellType}
            onChange={(e) => setShellType(e.target.value)}
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
          >
            <option value="bash">Bash</option>
            <option value="python">Python</option>
            <option value="nc">Netcat</option>
            <option value="php">PHP</option>
            <option value="powershell">PowerShell</option>
          </select>
          
          <input
            type="text"
            placeholder="Local Host (LHOST)"
            value={lhost}
            onChange={(e) => setLhost(e.target.value)}
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
          />
          
          <input
            type="text"
            placeholder="Local Port (LPORT)"
            value={lport}
            onChange={(e) => setLport(e.target.value)}
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
          />
        </div>

        <button
          onClick={generatePayload}
          className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors"
        >
          Generate Payload
        </button>

        {payload && (
          <div className="mt-6 space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <h4 className="font-semibold">Raw Payload:</h4>
                <button
                  onClick={() => copyToClipboard(payload.payload)}
                  className="text-blue-600 hover:text-blue-800 text-sm"
                >
                  Copy
                </button>
              </div>
              <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm break-all">
                {payload.payload}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <h4 className="font-semibold">Base64 Encoded:</h4>
                <button
                  onClick={() => copyToClipboard(payload.base64)}
                  className="text-blue-600 hover:text-blue-800 text-sm"
                >
                  Copy
                </button>
              </div>
              <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm break-all">
                {payload.base64}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Scan Results Component
const ScanResults = () => {
  const [results, setResults] = useState([]);

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {
    try {
      const response = await axios.get(`${API}/results`);
      setResults(response.data);
    } catch (error) {
      console.error('Error fetching results:', error);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Scan Results</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {results.map(result => (
          <div key={result.id} className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex justify-between items-start mb-3">
              <h3 className="text-lg font-semibold text-gray-800">{result.scan_type}</h3>
              <span className={`px-3 py-1 rounded-full text-sm ${
                result.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
              }`}>
                {result.status}
              </span>
            </div>
            
            <p className="text-gray-600 text-sm mb-3">Target: {result.target_id}</p>
            <p className="text-gray-500 text-xs mb-4">{new Date(result.timestamp).toLocaleString()}</p>
            
            <div className="bg-gray-50 p-3 rounded-lg max-h-48 overflow-y-auto">
              <pre className="text-xs text-gray-700">{JSON.stringify(result.result, null, 2)}</pre>
            </div>
          </div>
        ))}
      </div>

      {results.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No scan results found</p>
          <p className="text-gray-400 text-sm mt-2">Run some scans to see results here</p>
        </div>
      )}
    </div>
  );
};

// Main App Component
function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const { socket, messages } = useWebSocket();

  const renderCurrentView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard messages={messages} />;
      case 'targets':
        return <TargetManagement />;
      case 'recon':
        return <Reconnaissance />;
      case 'webscan':
        return <WebTesting />;
      case 'passwords':
        return <PasswordTools />;
      case 'payloads':
        return <PayloadGenerator />;
      case 'results':
        return <ScanResults />;
      default:
        return <Dashboard messages={messages} />;
    }
  };

  return (
    <div className="App min-h-screen bg-gray-100">
      <BrowserRouter>
        <div className="flex">
          <Navigation currentView={currentView} setCurrentView={setCurrentView} />
          <main className="flex-1 p-8">
            {renderCurrentView()}
          </main>
        </div>
      </BrowserRouter>
    </div>
  );
}

export default App;