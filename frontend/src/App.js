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
      setMessages(prev => [...prev.slice(-19), event.data]);
    };
    
    ws.onclose = () => {
      console.log('WebSocket disconnected');
      setSocket(null);
    };
    
    return () => ws.close();
  }, []);

  return { socket, messages };
};

// Wizard Step Indicator
const WizardStepIndicator = ({ currentStep, totalSteps, stepTitles }) => {
  return (
    <div className="flex items-center justify-center mb-8 px-4">
      {stepTitles.map((title, index) => {
        const stepNumber = index + 1;
        const isActive = stepNumber === currentStep;
        const isCompleted = stepNumber < currentStep;
        
        return (
          <div key={index} className="flex items-center">
            {/* Step Circle */}
            <div className={`flex items-center justify-center w-10 h-10 rounded-full text-sm font-bold transition-all duration-300 ${
              isCompleted 
                ? 'bg-green-600 text-white' 
                : isActive 
                  ? 'bg-red-600 text-white ring-4 ring-red-200' 
                  : 'bg-gray-300 text-gray-600'
            }`}>
              {isCompleted ? '✓' : stepNumber}
            </div>
            
            {/* Step Label */}
            <div className={`ml-2 text-sm font-medium ${
              isActive ? 'text-red-600' : isCompleted ? 'text-green-600' : 'text-gray-500'
            }`}>
              {title}
            </div>
            
            {/* Connector Line */}
            {index < stepTitles.length - 1 && (
              <div className={`w-16 h-1 mx-4 rounded transition-all duration-300 ${
                stepNumber < currentStep ? 'bg-green-600' : 'bg-gray-300'
              }`} />
            )}
          </div>
        );
      })}
    </div>
  );
};

// Real-time Activity Feed
const ActivityFeed = ({ messages }) => {
  const feedRef = useRef(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm h-64 overflow-y-auto" ref={feedRef}>
      {messages.length > 0 ? (
        messages.map((msg, index) => (
          <div key={index} className="mb-1">
            <span className="text-gray-500">[{new Date().toLocaleTimeString()}]</span> {msg}
          </div>
        ))
      ) : (
        <div className="text-gray-500 text-center mt-20">
          <div className="animate-pulse">🔍 Waiting for reconnaissance to begin...</div>
        </div>
      )}
    </div>
  );
};

// Step 1: Target Input
const Step1TargetInput = ({ onNext, isLoading }) => {
  const [target, setTarget] = useState('');
  const [targetName, setTargetName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (target.trim()) {
      onNext({
        target: target.trim(),
        name: targetName.trim() || target.trim()
      });
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">🎯 Target Input</h2>
        <p className="text-gray-600 text-lg">
          Enter your target domain or IP address to begin automated reconnaissance
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white p-8 rounded-xl shadow-lg border-l-4 border-red-500">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Target Domain or IP Address *
              </label>
              <input
                type="text"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="example.com or 192.168.1.1"
                className="w-full p-4 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                required
                disabled={isLoading}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Target Name (Optional)
              </label>
              <input
                type="text"
                value={targetName}
                onChange={(e) => setTargetName(e.target.value)}
                placeholder="Friendly name for this target"
                className="w-full p-4 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                disabled={isLoading}
              />
            </div>
          </div>
        </div>

        <div className="text-center">
          <button
            type="submit"
            disabled={!target.trim() || isLoading}
            className="bg-red-600 text-white px-8 py-4 text-lg font-semibold rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-lg"
          >
            {isLoading ? (
              <span className="flex items-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>
                Starting Reconnaissance...
              </span>
            ) : (
              '🚀 Begin Automated Reconnaissance'
            )}
          </button>
        </div>
      </form>

      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-blue-800 mb-2">What happens next?</h3>
        <ul className="text-blue-700 space-y-1 text-sm">
          <li>• 🔍 Automated DNS enumeration and subdomain discovery</li>
          <li>• 📋 WHOIS information gathering</li>
          <li>• 🔍 Comprehensive port scanning</li>
          <li>• 🌐 Web service discovery and fingerprinting</li>
          <li>• 🧠 Smart suggestions for next attack vectors</li>
        </ul>
      </div>
    </div>
  );
};

// Step 2: Automated Reconnaissance
const Step2AutoReconnaissance = ({ targetData, onNext, messages }) => {
  const [reconData, setReconData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    runReconnaissance();
  }, []);

  const runReconnaissance = async () => {
    try {
      setLoading(true);
      const response = await axios.post(`${API}/wizard/recon`, {
        target: targetData.target,
        deep_scan: true,
        web_discovery: true
      });
      
      setReconData(response.data);
      setLoading(false);
      
      // Auto-advance to next step after 3 seconds
      setTimeout(() => {
        onNext(response.data);
      }, 3000);
      
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">🔍 Automated Reconnaissance</h2>
        <p className="text-gray-600 text-lg">
          Running comprehensive automated reconnaissance on <strong>{targetData.target}</strong>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Real-time Activity Feed */}
        <div>
          <h3 className="text-xl font-semibold mb-4 text-gray-800">📡 Live Activity Feed</h3>
          <ActivityFeed messages={messages} />
        </div>

        {/* Reconnaissance Results */}
        <div>
          <h3 className="text-xl font-semibold mb-4 text-gray-800">📊 Results Summary</h3>
          
          {loading && (
            <div className="bg-white p-8 rounded-xl shadow-lg text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-red-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Running automated reconnaissance...</p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-6">
              <h4 className="text-red-800 font-semibold mb-2">❌ Error</h4>
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {reconData && (
            <div className="space-y-4">
              {/* DNS Results */}
              <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-blue-500">
                <h4 className="font-semibold text-blue-800 mb-3">🌐 DNS Information</h4>
                <div className="text-sm">
                  <p><strong>Subdomains Found:</strong> {reconData.dns?.subdomains?.length || 0}</p>
                  <p><strong>DNS Records:</strong> {Object.keys(reconData.dns?.records || {}).length}</p>
                </div>
              </div>

              {/* Port Scan Results */}
              <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-green-500">
                <h4 className="font-semibold text-green-800 mb-3">🔍 Port Scan</h4>
                <div className="text-sm">
                  <p><strong>Open Ports:</strong> {Array.isArray(reconData.ports) ? reconData.ports.length : 0}</p>
                  {Array.isArray(reconData.ports) && reconData.ports.slice(0, 5).map((port, index) => (
                    <div key={index} className="text-green-700">
                      Port {port.port}: {port.service}
                    </div>
                  ))}
                </div>
              </div>

              {/* Web Services */}
              <div className="bg-white p-6 rounded-xl shadow-lg border-l-4 border-purple-500">
                <h4 className="font-semibold text-purple-800 mb-3">🌐 Web Services</h4>
                <div className="text-sm">
                  <p><strong>Web Servers Found:</strong> {reconData.web_services?.length || 0}</p>
                  {reconData.web_services?.map((service, index) => (
                    <div key={index} className="text-purple-700">
                      {service.url} - {service.info?.server || 'Unknown'}
                    </div>
                  ))}
                </div>
              </div>

              {!loading && (
                <div className="text-center mt-6">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <p className="text-green-800 font-semibold">✅ Reconnaissance Complete!</p>
                    <p className="text-green-700 text-sm">Advancing to analysis in 3 seconds...</p>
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

// Step 3: Smart Analysis & Suggestions
const Step3SmartAnalysis = ({ reconData, onNext }) => {
  const [selectedActions, setSelectedActions] = useState([]);
  
  const suggestions = reconData?.suggestions || [];

  const toggleAction = (action) => {
    setSelectedActions(prev => 
      prev.includes(action) 
        ? prev.filter(a => a !== action)
        : [...prev, action]
    );
  };

  const executeSelectedActions = () => {
    if (selectedActions.length > 0) {
      onNext({ selectedActions, reconData });
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'border-red-500 bg-red-50';
      case 'medium': return 'border-yellow-500 bg-yellow-50';
      case 'low': return 'border-green-500 bg-green-50';
      default: return 'border-gray-500 bg-gray-50';
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high': return '🔴';
      case 'medium': return '🟡';
      case 'low': return '🟢';
      default: return '⚪';
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">🧠 Smart Analysis & Attack Planning</h2>
        <p className="text-gray-600 text-lg">
          Based on reconnaissance data, here are the recommended attack vectors
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Reconnaissance Summary */}
        <div>
          <h3 className="text-xl font-semibold mb-4 text-gray-800">📊 Reconnaissance Summary</h3>
          
          <div className="space-y-4">
            <div className="bg-white p-6 rounded-xl shadow-lg">
              <h4 className="font-semibold text-gray-800 mb-4">🎯 Target: {reconData.target}</h4>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {Array.isArray(reconData.ports) ? reconData.ports.length : 0}
                  </div>
                  <div className="text-blue-700 text-sm">Open Ports</div>
                </div>
                
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {reconData.web_services?.length || 0}
                  </div>
                  <div className="text-purple-700 text-sm">Web Services</div>
                </div>
                
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {reconData.dns?.subdomains?.length || 0}
                  </div>
                  <div className="text-green-700 text-sm">Subdomains</div>
                </div>
                
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">
                    {suggestions.length}
                  </div>
                  <div className="text-red-700 text-sm">Attack Vectors</div>
                </div>
              </div>
            </div>

            {/* Open Ports Detail */}
            {Array.isArray(reconData.ports) && reconData.ports.length > 0 && (
              <div className="bg-white p-6 rounded-xl shadow-lg">
                <h4 className="font-semibold text-gray-800 mb-3">🔍 Open Ports</h4>
                <div className="space-y-2">
                  {reconData.ports.slice(0, 10).map((port, index) => (
                    <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <span className="font-mono">Port {port.port}</span>
                      <span className="text-sm text-gray-600">{port.service}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Smart Suggestions */}
        <div>
          <h3 className="text-xl font-semibold mb-4 text-gray-800">🎯 Recommended Actions</h3>
          
          {suggestions.length === 0 ? (
            <div className="bg-gray-50 p-8 rounded-xl text-center">
              <p className="text-gray-600">No specific attack vectors identified.</p>
              <p className="text-gray-500 text-sm mt-2">This might indicate a well-secured target.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {suggestions.map((suggestion, index) => (
                <div 
                  key={index} 
                  className={`p-6 rounded-xl shadow-lg border-2 cursor-pointer transition-all duration-300 ${getPriorityColor(suggestion.priority)} ${
                    selectedActions.includes(suggestion) ? 'ring-4 ring-blue-200' : ''
                  }`}
                  onClick={() => toggleAction(suggestion)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center mb-2">
                        <span className="mr-2">{getPriorityIcon(suggestion.priority)}</span>
                        <h4 className="font-semibold text-gray-800">{suggestion.title}</h4>
                        <div className={`ml-auto px-2 py-1 rounded-full text-xs font-medium ${
                          suggestion.priority === 'high' ? 'bg-red-100 text-red-800' :
                          suggestion.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {suggestion.priority.toUpperCase()}
                        </div>
                      </div>
                      <p className="text-gray-600 text-sm mb-3">{suggestion.description}</p>
                      
                      {suggestion.data && (
                        <div className="bg-gray-100 p-2 rounded text-xs font-mono">
                          Target: {JSON.stringify(suggestion.data)}
                        </div>
                      )}
                    </div>
                    
                    <div className="ml-4">
                      {selectedActions.includes(suggestion) ? (
                        <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center">
                          ✓
                        </div>
                      ) : (
                        <div className="w-6 h-6 border-2 border-gray-300 rounded-full"></div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              
              <div className="mt-8 text-center">
                <p className="text-gray-600 mb-4">
                  Selected {selectedActions.length} action{selectedActions.length !== 1 ? 's' : ''} for execution
                </p>
                
                <button
                  onClick={executeSelectedActions}
                  disabled={selectedActions.length === 0}
                  className="bg-red-600 text-white px-8 py-4 text-lg font-semibold rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-lg"
                >
                  {selectedActions.length > 0 ? (
                    `🚀 Execute ${selectedActions.length} Selected Action${selectedActions.length !== 1 ? 's' : ''}`
                  ) : (
                    'Select Actions to Execute'
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Step 4: Automated Execution
const Step4AutomatedExecution = ({ executionData, onNext, messages }) => {
  const [results, setResults] = useState({});
  const [currentAction, setCurrentAction] = useState(0);
  const [loading, setLoading] = useState(true);
  const [completed, setCompleted] = useState(false);

  const selectedActions = executionData?.selectedActions || [];

  useEffect(() => {
    executeActions();
  }, []);

  const executeActions = async () => {
    if (!selectedActions || selectedActions.length === 0) {
      setLoading(false);
      setCompleted(true);
      return;
    }

    const sessionId = 'session_' + Date.now();
    const actionResults = {};

    for (let i = 0; i < selectedActions.length; i++) {
      const action = selectedActions[i];
      setCurrentAction(i);

      try {
        const response = await axios.post(`${API}/wizard/quick-action`, {
          session_id: sessionId,
          action_type: action.action,
          target_data: action.data
        });

        actionResults[action.action] = response.data;
        setResults(prev => ({ ...prev, [action.action]: response.data }));

        // Wait a bit between actions
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (error) {
        actionResults[action.action] = { error: error.message, success: false };
        setResults(prev => ({ ...prev, [action.action]: { error: error.message, success: false } }));
      }
    }

    setLoading(false);
    setCompleted(true);

    // Auto-advance after 5 seconds
    setTimeout(() => {
      onNext({ results: actionResults, executionData });
    }, 5000);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">⚔️ Automated Execution</h2>
        <p className="text-gray-600 text-lg">
          Executing {selectedActions.length} selected attack vector{selectedActions.length !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Execution Progress */}
        <div>
          <h3 className="text-xl font-semibold mb-4 text-gray-800">⚡ Execution Progress</h3>
          
          <div className="space-y-4">
            {selectedActions.map((action, index) => {
              const isCompleted = index < currentAction || completed;
              const isCurrent = index === currentAction && !completed;
              const isPending = index > currentAction && !completed;

              return (
                <div key={index} className={`p-4 rounded-lg border-2 transition-all duration-300 ${
                  isCompleted ? 'border-green-500 bg-green-50' :
                  isCurrent ? 'border-blue-500 bg-blue-50' :
                  'border-gray-300 bg-gray-50'
                }`}>
                  <div className="flex items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold mr-3 ${
                      isCompleted ? 'bg-green-600' :
                      isCurrent ? 'bg-blue-600' :
                      'bg-gray-400'
                    }`}>
                      {isCompleted ? '✓' : isCurrent ? '⚡' : index + 1}
                    </div>
                    
                    <div className="flex-1">
                      <h4 className="font-semibold">{action.title}</h4>
                      <p className="text-sm text-gray-600">{action.description}</p>
                      
                      {results[action.action] && (
                        <div className="mt-2">
                          {results[action.action].success ? (
                            <span className="text-green-600 text-sm font-medium">✅ Completed successfully</span>
                          ) : (
                            <span className="text-red-600 text-sm font-medium">❌ Error occurred</span>
                          )}
                        </div>
                      )}
                    </div>

                    {isCurrent && !completed && (
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {completed && (
            <div className="mt-6 text-center">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-green-800 font-semibold">🎉 Execution Complete!</p>
                <p className="text-green-700 text-sm">Advancing to results in 5 seconds...</p>
              </div>
            </div>
          )}
        </div>

        {/* Live Activity Feed */}
        <div>
          <h3 className="text-xl font-semibold mb-4 text-gray-800">📡 Live Activity</h3>
          <ActivityFeed messages={messages} />

          {/* Quick Results Summary */}
          {Object.keys(results).length > 0 && (
            <div className="mt-6">
              <h4 className="font-semibold text-gray-800 mb-3">📊 Quick Results</h4>
              <div className="space-y-3">
                {Object.entries(results).map(([action, result]) => (
                  <div key={action} className={`p-3 rounded-lg border ${
                    result.success ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">{action.replace('_', ' ').toUpperCase()}</span>
                      <span className={`text-sm font-medium ${
                        result.success ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {result.success ? 'SUCCESS' : 'FAILED'}
                      </span>
                    </div>
                    
                    {result.results && (
                      <div className="mt-2 text-xs text-gray-600">
                        {typeof result.results === 'object' ? 
                          `${Object.keys(result.results).length} results found` :
                          'Results available'
                        }
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Step 5: Results & Report
const Step5ResultsReport = ({ finalData }) => {
  const [showDetails, setShowDetails] = useState({});
  const [reportGenerated, setReportGenerated] = useState(false);

  const toggleDetails = (key) => {
    setShowDetails(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const generateReport = () => {
    // In a real app, this would generate a PDF or detailed report
    setReportGenerated(true);
  };

  const results = finalData.results || {};
  const totalActions = Object.keys(results).length;
  const successfulActions = Object.values(results).filter(r => r.success).length;
  const vulnerabilitiesFound = Object.values(results).reduce((total, result) => {
    if (result.results) {
      if (result.results.sql_injection?.vulnerable) total++;
      if (result.results.xss?.vulnerable) total++;
      if (result.results.directory_enumeration?.found?.length > 0) total++;
    }
    return total;
  }, 0);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">📊 Assessment Complete</h2>
        <p className="text-gray-600 text-lg">
          Your automated penetration test has been completed
        </p>
      </div>

      {/* Executive Summary */}
      <div className="bg-gradient-to-r from-red-600 to-red-800 text-white p-8 rounded-xl shadow-lg mb-8">
        <h3 className="text-2xl font-bold mb-6">🎯 Executive Summary</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold">{totalActions}</div>
            <div className="text-red-100">Tests Executed</div>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold">{successfulActions}</div>
            <div className="text-red-100">Successful Tests</div>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-yellow-300">{vulnerabilitiesFound}</div>
            <div className="text-red-100">Vulnerabilities Found</div>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-green-300">
              {vulnerabilitiesFound === 0 ? 'SECURE' : vulnerabilitiesFound < 3 ? 'MODERATE' : 'HIGH RISK'}
            </div>
            <div className="text-red-100">Risk Level</div>
          </div>
        </div>
      </div>

      {/* Detailed Results */}
      <div className="space-y-6">
        <h3 className="text-2xl font-semibold text-gray-800">🔍 Detailed Results</h3>
        
        {Object.entries(results).map(([actionType, result], index) => (
          <div key={index} className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div 
              className={`p-6 cursor-pointer transition-all duration-300 ${
                result.success ? 'bg-green-50 border-l-4 border-green-500' : 'bg-red-50 border-l-4 border-red-500'
              }`}
              onClick={() => toggleDetails(actionType)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xl font-semibold">
                    {result.success ? '✅' : '❌'} {actionType.replace('_', ' ').toUpperCase()}
                  </h4>
                  <p className="text-gray-600 mt-1">
                    {result.success ? 'Test completed successfully' : `Error: ${result.error || 'Unknown error'}`}
                  </p>
                </div>
                
                <div className="text-2xl text-gray-400">
                  {showDetails[actionType] ? '▼' : '▶'}
                </div>
              </div>
            </div>

            {showDetails[actionType] && result.results && (
              <div className="p-6 border-t bg-gray-50">
                <pre className="text-sm bg-gray-900 text-green-400 p-4 rounded-lg overflow-auto max-h-64">
                  {JSON.stringify(result.results, null, 2)}
                </pre>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="mt-12 text-center space-y-4">
        <button
          onClick={generateReport}
          className="bg-blue-600 text-white px-8 py-4 text-lg font-semibold rounded-lg hover:bg-blue-700 transition-all duration-300 shadow-lg mr-4"
        >
          📄 Generate Detailed Report
        </button>
        
        <button
          onClick={() => window.location.reload()}
          className="bg-red-600 text-white px-8 py-4 text-lg font-semibold rounded-lg hover:bg-red-700 transition-all duration-300 shadow-lg"
        >
          🔄 Start New Assessment
        </button>

        {reportGenerated && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800 font-semibold">✅ Report Generated Successfully!</p>
            <p className="text-green-700 text-sm">Your detailed penetration test report is ready for download.</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Main Wizard Component
const HackNestWizard = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [wizardData, setWizardData] = useState({});
  const [loading, setLoading] = useState(false);
  const { messages } = useWebSocket();

  const stepTitles = [
    'Target Input',
    'Reconnaissance', 
    'Analysis',
    'Execution',
    'Results'
  ];

  const nextStep = (stepData = {}) => {
    setWizardData(prev => ({ ...prev, [`step${currentStep}`]: stepData }));
    setCurrentStep(prev => prev + 1);
  };

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return <Step1TargetInput onNext={nextStep} isLoading={loading} />;
      case 2:
        return <Step2AutoReconnaissance targetData={wizardData.step1} onNext={nextStep} messages={messages} />;
      case 3:
        return <Step3SmartAnalysis reconData={wizardData.step2} onNext={nextStep} />;
      case 4:
        return <Step4AutomatedExecution executionData={wizardData.step3} onNext={nextStep} messages={messages} />;
      case 5:
        return <Step5ResultsReport finalData={wizardData.step4} />;
      default:
        return <Step1TargetInput onNext={nextStep} isLoading={loading} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-gray-900 text-white py-6">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-red-400">HackNest Wizard</h1>
              <p className="text-gray-400">Automated Penetration Testing Platform</p>
            </div>
            
            <div className="text-right">
              <div className="text-2xl font-bold">Step {currentStep}/5</div>
              <div className="text-gray-400">{stepTitles[currentStep - 1]}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="bg-white py-8 shadow-sm">
        <WizardStepIndicator 
          currentStep={currentStep} 
          totalSteps={5} 
          stepTitles={stepTitles} 
        />
      </div>

      {/* Main Content */}
      <div className="py-12 px-4">
        {renderCurrentStep()}
      </div>

      {/* Footer */}
      <div className="bg-gray-800 text-gray-300 py-8 mt-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p>HackNest v2.0 - Automated Penetration Testing Platform</p>
          <p className="text-sm text-gray-500 mt-2">Built for security professionals by security professionals</p>
        </div>
      </div>
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HackNestWizard />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;