/**
 * APEX HORIZON DATABASE.JS - PRODUCTION BANKING ENGINE
 * Centralized logic for Apex Horizon authentication, admin controls, and UI state management.
 */

const CONFIG = {
    // REPLACE WITH YOUR ACTUAL PRODUCTION API BASE URL
    API_BASE: "https://api.apexhorizon.com/v1" 
};

// 1. APEX HORIZON API SERVICE LAYER
const API = {
    async request(endpoint, method = 'GET', body = null) {
        const token = localStorage.getItem('apex_auth_token');
        const headers = { 
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '' 
        };

        UI.showLoader(true);
        try {
            const response = await fetch(`${CONFIG.API_BASE}${endpoint}`, { 
                method, 
                headers, 
                body: body ? JSON.stringify(body) : null 
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                if (response.status === 401) ApexAuth.logout();
                throw new Error(data.message || 'Apex Horizon: Request failed');
            }
            return data;
        } catch (err) {
            UI.notify(err.message, 'error');
            throw err;
        } finally {
            UI.showLoader(false);
        }
    }
};

// 2. APEX HORIZON AUTH & SECURITY MANAGER
const ApexAuth = {
    get user() { return JSON.parse(localStorage.getItem('apex_user_session')); },
    isAdmin() { return this.user?.role === 'ADMIN'; },
    
    check() {
        if (!localStorage.getItem('apex_auth_token')) window.location.href = '/login.html';
        if (window.location.pathname.includes('admin') && !this.isAdmin()) {
            window.location.href = '/dashboard.html';
        }
    },
    
    logout() {
        localStorage.clear();
        window.location.href = '/login.html';
    }
};

// 3. APEX HORIZON UI UTILITIES
const UI = {
    formatCurrency: (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val),
    notify: (msg, type) => alert(`[APEX HORIZON] ${type.toUpperCase()}: ${msg}`),
    showLoader: (show) => { /* Apex Horizon Loader Logic */ },
    confirmAction: (msg) => confirm(`Apex Horizon Security: ${msg}`)
};

// 4. APEX HORIZON CORE BANKING & ADMIN ENGINE
const ApexEngine = {
    async fetchDashboard() {
        const data = await API.request('/account/summary');
        this.renderDashboardUI(data);
    },

    async processTransfer(payload) {
        if (!payload.amount || payload.amount <= 0) return UI.notify("Invalid amount", "error");
        await API.request('/transfers', 'POST', payload);
        UI.notify("Transfer successful", "success");
        this.fetchDashboard();
    },

    async adminFundAccount(userId, amount) {
        if (!ApexAuth.isAdmin()) return;
        if (UI.confirmAction(`Confirm funding $${amount} to Apex user ${userId}?`)) {
            await API.request(`/admin/users/${userId}/fund`, 'POST', { amount });
            UI.notify("Account successfully funded.", "success");
        }
    },

    async fetchAdminStats() {
        if (!ApexAuth.isAdmin()) return;
        const stats = await API.request('/admin/stats');
        this.renderAdminUI(stats);
    },

    renderDashboardUI(data) {
        const balanceEl = document.getElementById('balance-display');
        if (balanceEl) balanceEl.innerText = UI.formatCurrency(data.balance);
    },

    renderAdminUI(stats) {
        const userCountEl = document.getElementById('total-users-count');
        if (userCountEl) userCountEl.innerText = stats.totalUsers;
    }
};

// 5. APEX HORIZON INITIALIZATION
document.addEventListener('DOMContentLoaded', () => {
    if (!window.location.pathname.includes('login')) {
        ApexAuth.check();
    }
    
    const pageId = document.body.id;
    switch(pageId) {
        case 'user-dashboard':
            ApexEngine.fetchDashboard();
            break;
        case 'admin-console':
            if (ApexAuth.isAdmin()) ApexEngine.fetchAdminStats();
            break;
    }
});

window.ApexEngine = ApexEngine;
window.ApexAuth = ApexAuth;
