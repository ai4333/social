// Business Planner Frontend
class BusinessPlanner {
  constructor() {
    this.currentPlan = null;
    this.setupEventListeners();
    this.initTabs();
    this.loadPlans();
  }

  setupEventListeners() {
    // New Plan Button
    document.getElementById('newPlanBtn')?.addEventListener('click', () => this.showPlanForm());
    
    // Save Plan Form
    document.getElementById('savePlanBtn')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.savePlan();
    });
    
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = e.target.getAttribute('data-tab');
        this.switchTab(tab);
      });
    });
  }
  
  initTabs() {
    // Show chat tab by default
    document.getElementById('chatTab')?.classList.add('active');
    document.getElementById('chatContent')?.classList.add('active');
  }
  
  switchTab(tabName) {
    // Update active tab button
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });
    
    // Show corresponding content
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.toggle('active', content.id === `${tabName}Content`);
    });
  }
  
  async loadPlans() {
    try {
      const response = await fetch('/plans');
      const plans = await response.json();
      this.renderPlans(plans);
    } catch (error) {
      console.error('Error loading plans:', error);
    }
  }
  
  renderPlans(plans) {
    const container = document.getElementById('plansContainer');
    if (!container) return;
    
    if (plans.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <h3>No Business Plans Yet</h3>
          <p>Create your first business plan to get started</p>
          <button id="newPlanBtn" class="btn btn-primary">New Plan</button>
        </div>
      `;
      document.getElementById('newPlanBtn')?.addEventListener('click', () => this.showPlanForm());
      return;
    }
    
    container.innerHTML = `
      <div class="planner-header">
        <h2>Your Business Plans</h2>
        <button id="newPlanBtn" class="btn btn-primary">+ New Plan</button>
      </div>
      <div class="planner-grid" id="plansGrid"></div>
    `;
    
    const grid = document.getElementById('plansGrid');
    plans.forEach(plan => {
      const card = document.createElement('div');
      card.className = 'planner-card';
      card.innerHTML = `
        <h3>${plan.title}</h3>
        <p>${plan.description || 'No description'}</p>
        <div class="planner-actions">
          <button class="btn btn-outline" data-action="view" data-id="${plan.id}">View</button>
          <button class="btn btn-primary" data-action="edit" data-id="${plan.id}">Edit</button>
        </div>
      `;
      grid.appendChild(card);
    });
    
    // Add event listeners to action buttons
    document.querySelectorAll('[data-action="view"]').forEach(btn => {
      btn.addEventListener('click', (e) => this.viewPlan(e.target.dataset.id));
    });
    
    document.querySelectorAll('[data-action="edit"]').forEach(btn => {
      btn.addEventListener('click', (e) => this.editPlan(e.target.dataset.id));
    });
    
    document.getElementById('newPlanBtn')?.addEventListener('click', () => this.showPlanForm());
  }
  
  showPlanForm(plan = null) {
    const container = document.getElementById('plansContainer');
    if (!container) return;
    
    this.currentPlan = plan;
    
    container.innerHTML = `
      <div class="planner-form">
        <h2>${plan ? 'Edit' : 'New'} Business Plan</h2>
        <form id="planForm">
          <div class="form-group">
            <label for="planTitle">Title</label>
            <input type="text" id="planTitle" required value="${plan?.title || ''}">
          </div>
          <div class="form-group">
            <label for="planDescription">Description</label>
            <textarea id="planDescription" rows="3">${plan?.description || ''}</textarea>
          </div>
          <div class="form-actions">
            <button type="button" class="btn btn-outline" id="cancelPlanBtn">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Plan</button>
          </div>
        </form>
      </div>
    `;
    
    document.getElementById('planForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.savePlan();
    });
    
    document.getElementById('cancelPlanBtn')?.addEventListener('click', () => {
      this.loadPlans();
    });
  }
  
  async savePlan() {
    const title = document.getElementById('planTitle')?.value;
    const description = document.getElementById('planDescription')?.value;
    
    if (!title) return;
    
    try {
      const response = await fetch('/planner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: this.currentPlan?.id,
          title,
          description,
          sections: this.currentPlan?.sections || {}
        })
      });
      
      const result = await response.json();
      this.loadPlans();
    } catch (error) {
      console.error('Error saving plan:', error);
      alert('Failed to save plan. Please try again.');
    }
  }
  
  async viewPlan(planId) {
    try {
      const response = await fetch(`/plans/${planId}`);
      const plan = await response.json();
      
      // Show plan details in a modal or dedicated view
      const container = document.getElementById('plansContainer');
      if (!container) return;
      
      container.innerHTML = `
        <div class="plan-view">
          <div class="plan-header">
            <h2>${plan.title}</h2>
            <p class="plan-meta">Created: ${new Date(plan.createdAt).toLocaleDateString()}</p>
          </div>
          <div class="plan-content">
            ${plan.description ? `<div class="plan-section"><h3>Description</h3><p>${plan.description}</p></div>` : ''}
            ${this.renderPlanSections(plan.sections)}
          </div>
          <div class="plan-actions">
            <button class="btn btn-outline" id="backToPlans">← Back to Plans</button>
            <button class="btn btn-primary" id="editPlanBtn" data-id="${plan.id}">Edit Plan</button>
          </div>
        </div>
      `;
      
      document.getElementById('backToPlans')?.addEventListener('click', () => this.loadPlans());
      document.getElementById('editPlanBtn')?.addEventListener('click', (e) => this.editPlan(e.target.dataset.id));
      
    } catch (error) {
      console.error('Error viewing plan:', error);
      alert('Failed to load plan. Please try again.');
    }
  }
  
  renderPlanSections(sections) {
    if (!sections || Object.keys(sections).length === 0) {
      return '<div class="empty-section">No sections added yet. Add sections to build your business plan.</div>';
    }
    
    return Object.entries(sections).map(([section, content]) => `
      <div class="plan-section">
        <h3>${section}</h3>
        <div class="section-content">
          ${typeof content === 'string' ? content : JSON.stringify(content, null, 2)}
        </div>
      </div>
    `).join('');
  }
  
  editPlan(planId) {
    // In a real app, you would fetch the plan and show the form
    // For now, we'll just show a message
    alert(`Editing plan ${planId}. This would open the plan in edit mode.`);
  }
}

// Initialize the planner when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  // Only initialize if we're on a page with the planner
  if (document.querySelector('.tab-btn[data-tab="planner"]')) {
    window.planner = new BusinessPlanner();
  }
});
