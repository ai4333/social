// Social Media Optimization Frontend
class SocialOptimizer {
  constructor() {
    this.currentSessionId = null;
    this.ws = null;
    this.setupUI();
  }

  setupUI() {
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.initUI());
    } else {
      this.initUI();
    }
  }

  initUI() {
    // Add optimize button to sidebar
    const sidebarTop = document.querySelector('.sidebar .top');
    if (!sidebarTop) {
      console.error('Sidebar top not found, retrying...');
      setTimeout(() => this.initUI(), 500);
      return;
    }

    const optimizeBtn = document.createElement('button');
    optimizeBtn.id = 'optimizeBtn';
    optimizeBtn.textContent = '🚀 Optimize My Social Media';
    optimizeBtn.style.cssText = 'width: 100%; margin-top: 8px; padding: 12px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; font-weight: bold; border: none; border-radius: 10px; cursor: pointer;';
    optimizeBtn.addEventListener('click', () => {
      console.log('Optimize button clicked');
      this.showModal();
    });
    sidebarTop.appendChild(optimizeBtn);

    // Create modal overlay
    this.createModal();
    // Create action logs panel
    this.createLogsPanel();
    
    console.log('Social Optimizer initialized');
  }

  createModal() {
    const modal = document.createElement('div');
    modal.id = 'optimizeModal';
    modal.style.cssText = 'display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 10000; align-items: center; justify-content: center;';
    
    modal.innerHTML = `
      <div style="background: var(--panel); border: 1px solid var(--border); border-radius: 16px; padding: 24px; max-width: 500px; width: 90%; max-height: 90vh; overflow-y: auto;">
        <h2 style="margin-top: 0; color: var(--text);">Optimize Social Media Feed</h2>
        
        <div style="margin-bottom: 20px;">
          <label style="display: block; margin-bottom: 8px; color: var(--text); font-weight: 500;">Select Platform</label>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
            <button class="platform-btn" data-platform="instagram" style="padding: 16px; border: 2px solid var(--border); border-radius: 12px; background: var(--bg); color: var(--text); cursor: pointer; transition: all 0.2s;">
              📷 Instagram
            </button>
            <button class="platform-btn" data-platform="facebook" style="padding: 16px; border: 2px solid var(--border); border-radius: 12px; background: var(--bg); color: var(--text); cursor: pointer; transition: all 0.2s;">
              👥 Facebook
            </button>
            <button class="platform-btn" data-platform="youtube" style="padding: 16px; border: 2px solid var(--border); border-radius: 12px; background: var(--bg); color: var(--text); cursor: pointer; transition: all 0.2s;">
              ▶️ YouTube
            </button>
            <button class="platform-btn" data-platform="x" style="padding: 16px; border: 2px solid var(--border); border-radius: 12px; background: var(--bg); color: var(--text); cursor: pointer; transition: all 0.2s;">
              🐦 X (Twitter)
            </button>
          </div>
        </div>

        <div id="selectedPlatform" style="display: none; margin-bottom: 16px; padding: 12px; background: var(--bg); border-radius: 8px; color: var(--text);">
          Selected: <span id="platformName"></span>
        </div>

        <div id="startButtonContainer" style="display: none; margin-top: 16px;">
          <p style="color: var(--muted); font-size: 14px; margin-bottom: 12px;">
            Click below to open the selected platform in your browser. The assistant will guide you through the process.
          </p>
          <div style="display: flex; gap: 12px;">
            <button id="startOptimizeBtn" style="flex: 1; padding: 12px; background: #4299e1; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: bold;">
              Open Browser & Start
            </button>
            <button id="cancelOptimizeBtn" style="flex: 1; padding: 12px; background: transparent; color: var(--text); border: 1px solid var(--border); border-radius: 8px; cursor: pointer;">
              Cancel
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Store reference for later
    this.modal = modal;

    // Event listeners (set up after modal is in DOM)
    let selectedPlatform = null;
    const self = this;
    
    // Use event delegation for platform selection and modal close
    modal.addEventListener('click', (e) => {
      if (e.target.classList.contains('platform-btn')) {
        selectedPlatform = e.target.dataset.platform;
        self.selectedPlatform = selectedPlatform;
        modal.querySelectorAll('.platform-btn').forEach(b => {
          b.style.border = '2px solid var(--border)';
          b.style.background = 'var(--bg)';
        });
        e.target.style.border = '2px solid #4299e1';
        e.target.style.background = 'rgba(66, 153, 225, 0.1)';
        
        const selectedDiv = document.getElementById('selectedPlatform');
        const buttonContainer = document.getElementById('startButtonContainer');
        if (selectedDiv && buttonContainer) {
          selectedDiv.style.display = 'block';
          document.getElementById('platformName').textContent = e.target.textContent.trim();
          buttonContainer.style.display = 'block';
        }
      } else if (e.target === modal) {
        this.hideModal();
      }
    });

    // Set up start and cancel buttons
    setTimeout(() => {
      document.getElementById('startOptimizeBtn').addEventListener('click', () => {
        const platform = selectedPlatform || self.selectedPlatform;
        if (!platform) return alert('Please select a platform');
        
        // Just open browser, credentials will be asked in sidebar
        this.startOptimization(platform, '', '', '');
        this.hideModal();
      });

      document.getElementById('cancelOptimizeBtn').addEventListener('click', () => {
        this.hideModal();
      });
    }, 100);
  }

  createLogsPanel() {
    const logsPanel = document.createElement('div');
    logsPanel.id = 'optimizeLogs';
    logsPanel.style.cssText = 'display: none; position: fixed; bottom: 20px; right: 20px; width: 400px; max-height: 500px; background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 16px; z-index: 9999; box-shadow: 0 8px 32px rgba(0,0,0,0.3);';
    
    logsPanel.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
        <h3 style="margin: 0; color: var(--text); font-size: 16px;">🤖 Optimization Logs</h3>
        <button id="closeLogsBtn" style="background: none; border: none; color: var(--muted); cursor: pointer; font-size: 20px;">×</button>
      </div>
      <div id="logsContent" style="max-height: 400px; overflow-y: auto; font-size: 12px; color: var(--text);">
        <div style="color: var(--muted);">Waiting for optimization to start...</div>
      </div>
      <div style="margin-top: 12px; display: flex; gap: 8px;">
        <button id="stopOptimizeBtn" style="flex: 1; padding: 8px; background: #e53e3e; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 12px;">
          Stop
        </button>
      </div>
    `;

    document.body.appendChild(logsPanel);

    document.getElementById('closeLogsBtn').addEventListener('click', () => {
      logsPanel.style.display = 'none';
    });

    document.getElementById('stopOptimizeBtn').addEventListener('click', () => {
      if (this.currentSessionId) {
        this.stopOptimization();
      }
    });

    this.logsPanel = logsPanel;
    this.logsContent = document.getElementById('logsContent');
  }

  showModal() {
    if (!this.modal) {
      console.error('Modal not initialized');
      return;
    }
    console.log('Showing modal');
    this.modal.style.display = 'flex';
    this.selectedPlatform = null;
    // Reset form
    const usernameInput = document.getElementById('usernameInput');
    const passwordInput = document.getElementById('passwordInput');
    const goalInput = document.getElementById('goalInput');
    const credentialsForm = document.getElementById('credentialsForm');
    const selectedPlatform = document.getElementById('selectedPlatform');
    
    if (selectedPlatform) selectedPlatform.style.display = 'none';
    const buttonContainer = document.getElementById('startButtonContainer');
    if (buttonContainer) buttonContainer.style.display = 'none';
    
    this.modal.querySelectorAll('.platform-btn').forEach(b => {
      b.style.border = '2px solid var(--border)';
      b.style.background = 'var(--bg)';
    });
  }

  hideModal() {
    this.modal.style.display = 'none';
  }

  async startOptimization(platform, username, password, goal) {
    try {
      console.log('Starting optimization for', platform);
      
      // First, just open the browser and show assistant sidebar
      const response = await fetch('/optimize/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('Browser opened:', data);
      
      if (data.success) {
        this.currentSessionId = data.sessionId;
        this.showAssistantSidebar(platform, username, password, goal);
        this.connectWebSocket(data.sessionId);
      } else {
        alert('Failed to open browser: ' + (data.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Optimization error:', error);
      alert('Error: ' + error.message);
    }
  }

  showAssistantSidebar(platform, username, password, goal) {
    // Create assistant sidebar
    let sidebar = document.getElementById('assistantSidebar');
    if (!sidebar) {
      sidebar = document.createElement('div');
      sidebar.id = 'assistantSidebar';
      sidebar.style.cssText = 'position: fixed; right: 0; top: 0; width: 350px; height: 100vh; background: var(--panel); border-left: 1px solid var(--border); z-index: 10001; padding: 20px; overflow-y: auto; box-shadow: -4px 0 16px rgba(0,0,0,0.3);';
      document.body.appendChild(sidebar);
    }
    sidebar.style.display = 'block';

    // Step 1: Ask for credentials if not provided
    if (!username || !password) {
      sidebar.innerHTML = `
        <div style="margin-bottom: 20px;">
          <h2 style="color: var(--text); margin-top: 0;">🤖 Assistant</h2>
          <p style="color: var(--muted);">I've opened ${platform} for you. Please provide your login credentials:</p>
        </div>
        <div style="margin-bottom: 16px;">
          <label style="display: block; margin-bottom: 8px; color: var(--text);">Username/Email</label>
          <input type="text" id="sidebarUsername" style="width: 100%; padding: 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text);" />
        </div>
        <div style="margin-bottom: 16px;">
          <label style="display: block; margin-bottom: 8px; color: var(--text);">Password</label>
          <input type="password" id="sidebarPassword" style="width: 100%; padding: 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text);" />
        </div>
        <button id="submitCredentials" style="width: 100%; padding: 12px; background: #4299e1; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: bold;">
          Login & Continue
        </button>
      `;

      document.getElementById('submitCredentials').addEventListener('click', () => {
        const u = document.getElementById('sidebarUsername').value;
        const p = document.getElementById('sidebarPassword').value;
        if (!u || !p) {
          alert('Please enter both username and password');
          return;
        }
        this.submitCredentialsAndGoal(u, p, goal);
      });
    } else {
      // Credentials provided, go straight to goal
      this.askForGoal(platform, username, password, goal);
    }
  }

  askForGoal(platform, username, password, goal) {
    const sidebar = document.getElementById('assistantSidebar');
    
    if (!goal) {
      sidebar.innerHTML = `
        <div style="margin-bottom: 20px;">
          <h2 style="color: var(--text); margin-top: 0;">🤖 Assistant</h2>
          <p style="color: var(--muted);">Great! Now, what's your goal? What kind of content do you want to see?</p>
          <p style="color: var(--muted); font-size: 12px;">Example: "I want to learn trading", "Business tips", "Watch brand content", etc.</p>
        </div>
        <div style="margin-bottom: 16px;">
          <textarea id="sidebarGoal" rows="4" placeholder="e.g., I want to focus on trading content, business strategies, and motivational content..." style="width: 100%; padding: 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); resize: vertical;"></textarea>
        </div>
        <button id="submitGoal" style="width: 100%; padding: 12px; background: #4299e1; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: bold;">
          Start Optimizing
        </button>
      `;

      document.getElementById('submitGoal').addEventListener('click', () => {
        const g = document.getElementById('sidebarGoal').value;
        if (!g) {
          alert('Please enter your optimization goal');
          return;
        }
        this.submitCredentialsAndGoal(username, password, g);
      });
    } else {
      // Goal provided, start optimization
      this.submitCredentialsAndGoal(username, password, goal);
    }
  }

  async submitCredentialsAndGoal(username, password, goal) {
    const sidebar = document.getElementById('assistantSidebar');
    sidebar.innerHTML = `
      <div style="margin-bottom: 20px;">
        <h2 style="color: var(--text); margin-top: 0;">🤖 Assistant</h2>
        <p style="color: var(--muted);">Perfect! Starting optimization...</p>
      </div>
      <div id="assistantLogs" style="max-height: 500px; overflow-y: auto; font-size: 12px; color: var(--text);">
        <div style="color: var(--muted);">Initializing...</div>
      </div>
    `;

    const assistantLogs = document.getElementById('assistantLogs');

    try {
      const response = await fetch('/optimize/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          platform: this.selectedPlatform || 'instagram',
          username, 
          password, 
          goal,
          sessionId: this.currentSessionId 
        })
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        this.currentSessionId = data.sessionId;
        this.addAssistantLog('success', '✅ Logging in to Instagram...');
        this.addAssistantLog('info', '🤖 I will now optimize your feed based on: ' + goal);
        this.addAssistantLog('info', '📱 I will watch reels, follow relevant accounts, and like content that matches your interests!');
      } else {
        this.addAssistantLog('error', 'Failed: ' + (data.error || 'Unknown error'));
      }
    } catch (error) {
      this.addAssistantLog('error', 'Error: ' + error.message);
    }
  }

  addAssistantLog(type, message) {
    const logs = document.getElementById('assistantLogs');
    if (!logs) return;
    
    const logEntry = document.createElement('div');
    logEntry.style.cssText = `padding: 8px; margin-bottom: 6px; border-radius: 6px; background: ${
      type === 'error' ? 'rgba(229, 62, 62, 0.1)' :
      type === 'success' ? 'rgba(72, 187, 120, 0.1)' :
      'rgba(66, 153, 225, 0.1)'
    }; color: var(--text); border-left: 3px solid ${
      type === 'error' ? '#e53e3e' :
      type === 'success' ? '#48bb78' :
      '#4299e1'
    };`;
    
    const time = new Date().toLocaleTimeString();
    logEntry.innerHTML = `<span style="color: var(--muted); font-size: 10px;">[${time}]</span> ${message}`;
    
    logs.appendChild(logEntry);
    logs.scrollTop = logs.scrollHeight;
  }

  connectWebSocket(sessionId) {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/optimize/ws/${sessionId}`;
      console.log('Connecting WebSocket to:', wsUrl);
      
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('WebSocket connected');
        this.addLog('success', 'Connected to optimization service');
      };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('WebSocket message:', data);
        
        if (data.type === 'action') {
          const { action, status } = data;
          const emoji = {
            like: '👍',
            skip: '⏭️',
            save: '💾',
            follow: '👤',
            comment: '💬',
            watch: '👀',
            scroll: '📜'
          }[action.action] || '⚙️';
          
          const message = `${emoji} ${action.action.toUpperCase()}: ${action.reason}`;
          this.addLog(status, message);
          this.addAssistantLog(status, message);
        } else if (data.type === 'error') {
          this.addLog('error', `Error: ${data.message}`);
          this.addAssistantLog('error', `Error: ${data.message}`);
        } else if (data.type === 'stopped') {
          this.addLog('info', 'Optimization stopped');
          this.addAssistantLog('info', 'Optimization stopped');
          if (this.ws) {
            this.ws.close();
            this.ws = null;
          }
        } else if (data.type === 'status') {
          this.addAssistantLog('info', data.message);
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
        this.addLog('error', 'Failed to parse message: ' + error.message);
      }
    };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.addLog('error', 'WebSocket connection error - check console');
      };

      this.ws.onclose = (event) => {
        console.log('WebSocket closed:', event.code, event.reason);
        this.addLog('info', 'Disconnected from optimization service');
      };
    } catch (error) {
      console.error('WebSocket setup error:', error);
      this.addLog('error', 'Failed to setup WebSocket: ' + error.message);
    }
  }

  async stopOptimization() {
    if (!this.currentSessionId) return;

    try {
      await fetch(`/optimize/stop/${this.currentSessionId}`, { method: 'POST' });
      if (this.ws) {
        this.ws.close();
        this.ws = null;
      }
      this.currentSessionId = null;
      this.addLog('info', 'Stopping optimization...');
    } catch (error) {
      alert('Error stopping optimization: ' + error.message);
    }
  }

  showLogsPanel() {
    if (!this.logsPanel) {
      console.error('Logs panel not initialized');
      return;
    }
    this.logsPanel.style.display = 'block';
    if (this.logsContent) {
      this.logsContent.innerHTML = '';
    }
  }

  addLog(type, message) {
    const logEntry = document.createElement('div');
    logEntry.style.cssText = `padding: 8px; margin-bottom: 6px; border-radius: 6px; background: ${
      type === 'error' ? 'rgba(229, 62, 62, 0.1)' :
      type === 'success' ? 'rgba(72, 187, 120, 0.1)' :
      'rgba(66, 153, 225, 0.1)'
    }; color: var(--text); border-left: 3px solid ${
      type === 'error' ? '#e53e3e' :
      type === 'success' ? '#48bb78' :
      '#4299e1'
    };`;
    
    const time = new Date().toLocaleTimeString();
    logEntry.innerHTML = `<span style="color: var(--muted); font-size: 10px;">[${time}]</span> ${message}`;
    
    this.logsContent.appendChild(logEntry);
    this.logsContent.scrollTop = this.logsContent.scrollHeight;
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.socialOptimizer = new SocialOptimizer();
  });
} else {
  window.socialOptimizer = new SocialOptimizer();
}

