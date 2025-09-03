// Railway ID System Frontend JavaScript

const API_BASE_URL = 'http://localhost:5000/api';
let currentUser = null;
let authToken = null;

// Utility functions
const showElement = (id) => document.getElementById(id).classList.remove('d-none');
const hideElement = (id) => document.getElementById(id).classList.add('d-none');

const showError = (message, containerId = 'loginError') => {
    const errorDiv = document.getElementById(containerId);
    errorDiv.textContent = message;
    errorDiv.classList.remove('d-none');
};

const hideError = (containerId = 'loginError') => {
    document.getElementById(containerId).classList.add('d-none');
};

const apiRequest = async (endpoint, options = {}) => {
  try {
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(authToken && { 'Authorization': `Bearer ${authToken}` })
      },
      ...options
    };

    if (options.body && !(options.body instanceof FormData)) {
      config.body = JSON.stringify(options.body);
    } else if (options.body instanceof FormData) {
      delete config.headers['Content-Type']; // Let browser set boundary for FormData
    }

    console.log('Making API request to:', `${API_BASE_URL}${endpoint}`);
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    
    if (!response.ok) {
      let errorMessage = 'API request failed';
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch (e) {
        errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    return data;
    
  } catch (error) {
    console.error('API Request Error:', error);
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('Cannot connect to server. Please ensure the server is running.');
    }
    throw error;
  }
};

// Authentication functions
const login = async (username, password) => {
    try {
        const response = await apiRequest('/auth/login', {
            method: 'POST',
            body: { username, password }
        });

        authToken = response.token;
        currentUser = response.user;
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));

        showDashboard();
        return response;
    } catch (error) {
        throw error;
    }
};

const logout = () => {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    
    hideElement('dashboardSection');
    hideElement('licenseeDashboard');
    hideElement('chosDashboard');
    hideElement('acmDashboard');
    showElement('loginSection');
    
    document.getElementById('loginBtn').classList.remove('d-none');
    document.getElementById('logoutBtn').classList.add('d-none');
    document.getElementById('userInfo').classList.add('d-none');
};

const checkAuth = () => {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('currentUser');
    
    if (token && user) {
        authToken = token;
        currentUser = JSON.parse(user);
        showDashboard();
    }
};

// Dashboard functions
const showDashboard = () => {
    hideElement('loginSection');
    showElement('dashboardSection');
    
    document.getElementById('loginBtn').classList.add('d-none');
    document.getElementById('logoutBtn').classList.remove('d-none');
    document.getElementById('userInfo').classList.remove('d-none');
    document.getElementById('userInfo').textContent = `${currentUser.username} (${currentUser.role.toUpperCase()})`;
    
    // Show role-specific dashboard
    if (currentUser.role === 'licensee') {
        showElement('licenseeDashboard');
        document.getElementById('dashboardTitle').textContent = 'Licensee Dashboard';
        loadLicenseeDashboard();
    } else if (currentUser.role === 'ch_os') {
        showElement('chosDashboard');
        document.getElementById('dashboardTitle').textContent = 'Ch.OS Dashboard';
        loadChosDashboard();
    } else if (currentUser.role === 'acm') {
        showElement('acmDashboard');
        document.getElementById('dashboardTitle').textContent = 'ACM Dashboard';
        loadAcmDashboard();
    }
};

const loadLicenseeDashboard = async () => {
    try {
        // Load dashboard statistics
        const stats = await apiRequest('/applications/dashboard/stats');
        
        document.getElementById('inProgressCount').textContent = stats.data.statusCounts['In Progress'] || 0;
        document.getElementById('activeCount').textContent = stats.data.statusCounts['Approved'] || 0;
        document.getElementById('expiredCount').textContent = stats.data.statusCounts['Expired'] || 0;
        document.getElementById('terminatedCount').textContent = 
            (stats.data.statusCounts['Terminated'] || 0) + 
            (stats.data.statusCounts['Surrendered'] || 0) + 
            (stats.data.statusCounts['Lost'] || 0);

        // Load applications
        loadApplications();
        
        // Load stalls for dropdown
        loadStalls();

    } catch (error) {
        console.error('Error loading licensee dashboard:', error);
        showError('Error loading dashboard data');
    }
};

const loadChosDashboard = async () => {
    try {
        const stats = await apiRequest('/applications/dashboard/stats');
        document.getElementById('pendingReviewCount').textContent = stats.data.pendingReview || 0;
        
        // Load additional Ch.OS specific data
        loadChosApplications();
    } catch (error) {
        console.error('Error loading Ch.OS dashboard:', error);
        showError('Error loading dashboard data');
    }
};

const loadAcmDashboard = async () => {
    try {
        const stats = await apiRequest('/applications/dashboard/stats');
        document.getElementById('pendingApprovalCount').textContent = stats.data.pendingApproval || 0;
        
        // Load ACM specific data
        loadAcmApplications();
    } catch (error) {
        console.error('Error loading ACM dashboard:', error);
        showError('Error loading dashboard data');
    }
};

const loadApplications = async () => {
    try {
        const response = await apiRequest('/applications');
        const applications = response.data;
        
        const tbody = document.getElementById('applicationsTableBody');
        tbody.innerHTML = '';
        
        applications.forEach(app => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${app.applicationId}</td>
                <td>${app.staffName}</td>
                <td>${app.vendorType}</td>
                <td><span class="status-badge status-${app.status.toLowerCase().replace(/\s+/g, '-')}">${app.status}</span></td>
                <td>${new Date(app.submittedAt).toLocaleDateString()}</td>
                <td>
                    ${app.status === 'Approved' ? 
                        `<button class="btn btn-sm btn-success" onclick="downloadIdCard('${app._id}')">Download</button>` : 
                        `<button class="btn btn-sm btn-info" onclick="viewApplication('${app._id}')">View</button>`
                    }
                </td>
            `;
            tbody.appendChild(row);
        });

    } catch (error) {
        console.error('Error loading applications:', error);
        showError('Error loading applications');
    }
};

const loadStalls = async () => {
    try {
        const response = await apiRequest('/stalls');
        const stalls = response.data;
        
        const select = document.getElementById('stallSelect');
        select.innerHTML = '<option value="">Select Stall</option>';
        
        stalls.forEach(stall => {
            const option = document.createElement('option');
            option.value = stall._id;
            option.textContent = `Stall ${stall.number} - ${stall.station.name}`;
            option.dataset.stationName = stall.station.name;
            option.dataset.stallNumber = stall.number;
            select.appendChild(option);
        });

    } catch (error) {
        console.error('Error loading stalls:', error);
    }
};

// Application functions
const showNewApplicationForm = () => {
    const modal = new bootstrap.Modal(document.getElementById('newApplicationModal'));
    modal.show();
};

const submitApplication = async () => {
    try {
        const form = document.getElementById('newApplicationForm');
        const formData = new FormData(form);
        
        // Add stall number and station name from selected stall
        const stallSelect = document.getElementById('stallSelect');
        const selectedOption = stallSelect.options[stallSelect.selectedIndex];
        
        if (selectedOption.value) {
            formData.append('stallNumber', selectedOption.dataset.stallNumber);
            formData.append('stationName', selectedOption.dataset.stationName);
        }

        const response = await fetch(`${API_BASE_URL}/applications`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            },
            body: formData
        });

        const result = await response.json();

        if (response.ok) {
            alert('Application submitted successfully!');
            bootstrap.Modal.getInstance(document.getElementById('newApplicationModal')).hide();
            form.reset();
            loadApplications(); // Refresh the table
        } else {
            throw new Error(result.message || 'Failed to submit application');
        }

    } catch (error) {
        console.error('Error submitting application:', error);
        alert('Error submitting application: ' + error.message);
    }
};

const downloadIdCard = async (applicationId) => {
    try {
        const response = await fetch(`${API_BASE_URL}/id-cards/download/${applicationId}`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `ID-Card-${applicationId}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } else {
            throw new Error('Failed to download ID card');
        }

    } catch (error) {
        console.error('Error downloading ID card:', error);
        alert('Error downloading ID card: ' + error.message);
    }
};

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();

    // Login form
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        hideError();

        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        try {
            await login(username, password);
        } catch (error) {
            showError(error.message);
        }
    });

    // Logout button
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        logout();
    });

    // Check for verification URL
    const urlParams = new URLSearchParams(window.location.search);
    const verifyId = urlParams.get('verify');
    if (verifyId) {
        loadVerificationPage(verifyId);
    }
});

// Verification page functions
const loadVerificationPage = async (applicationId) => {
    try {
        hideElement('loginSection');
        hideElement('dashboardSection');
        showElement('verificationSection');

        const response = await fetch(`${API_BASE_URL.replace('/api', '')}/verify/${applicationId}`);
        const result = await response.json();

        const content = document.getElementById('verificationContent');

        if (result.success && result.isValid) {
            content.innerHTML = `
                <div class="verification-valid p-3">
                    <div class="row">
                        <div class="col-md-8">
                            <h5 class="text-success">✓ Valid ID Card</h5>
                            <table class="table table-borderless">
                                <tr><td><strong>ID Number:</strong></td><td>${result.data.idCardNumber}</td></tr>
                                <tr><td><strong>Name:</strong></td><td>${result.data.staffName}</td></tr>
                                <tr><td><strong>Date of Birth:</strong></td><td>${new Date(result.data.dateOfBirth).toLocaleDateString()}</td></tr>
                                <tr><td><strong>Blood Group:</strong></td><td>${result.data.bloodGroup}</td></tr>
                                <tr><td><strong>Department:</strong></td><td>${result.data.department}</td></tr>
                                <tr><td><strong>Mobile:</strong></td><td>${result.data.mobileNumber}</td></tr>
                                <tr><td><strong>Vendor Type:</strong></td><td>${result.data.vendorType}</td></tr>
                                <tr><td><strong>Station:</strong></td><td>${result.data.stationName}</td></tr>
                                <tr><td><strong>Stall:</strong></td><td>${result.data.stallNumber}</td></tr>
                                <tr><td><strong>Platform:</strong></td><td>${result.data.platformNumber}</td></tr>
                                <tr><td><strong>Valid Until:</strong></td><td>${new Date(result.data.expiryDate).toLocaleDateString()}</td></tr>
                            </table>
                            
                            <div class="mt-3">
                                <a href="${API_BASE_URL.replace('/api', '')}/verify/${applicationId}/documents/policeVerification" 
                                   target="_blank" class="btn btn-outline-primary btn-sm me-2">
                                    View Police Verification
                                </a>
                                <a href="${API_BASE_URL.replace('/api', '')}/verify/${applicationId}/documents/medicalCertificate" 
                                   target="_blank" class="btn btn-outline-primary btn-sm">
                                    View Medical Certificate
                                </a>
                            </div>
                        </div>
                        <div class="col-md-4 text-center">
                            <img src="${API_BASE_URL.replace('/api', '')}/verify/${applicationId}/photo" 
                                 alt="Staff Photo" class="staff-photo mb-2" 
                                 onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEyMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEyMCIgZmlsbD0iI2Y4ZjlmYSIgc3Ryb2tlPSIjZGVlMmU2Ii8+PHRleHQgeD0iNTAiIHk9IjY1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTIiIGZpbGw9IiM2Yzc1N2QiPlBIT1RPPC90ZXh0Pjwvc3ZnPg=='">
                            <div class="small text-muted">Issued: ${new Date(result.data.issuedAt).toLocaleDateString()}</div>
                        </div>
                    </div>
                </div>
            `;
        } else {
            content.innerHTML = `
                <div class="verification-invalid p-3">
                    <h5 class="text-danger">✗ Invalid ID Card</h5>
                    <p><strong>Status:</strong> ${result.status || 'Invalid'}</p>
                    ${result.data ? `
                        <p><strong>Name:</strong> ${result.data.staffName}</p>
                        <p><strong>ID Number:</strong> ${result.data.idCardNumber || 'N/A'}</p>
                        ${result.data.statusReason ? `<p><strong>Reason:</strong> ${result.data.statusReason}</p>` : ''}
                    ` : ''}
                    <div class="alert alert-warning">
                        This ID card is not valid. Please contact the railway administration.
                    </div>
                </div>
            `;
        }

    } catch (error) {
        console.error('Error loading verification:', error);
        document.getElementById('verificationContent').innerHTML = `
            <div class="alert alert-danger">
                Error loading verification data. Please try again.
            </div>
        `;
    }
};

// Ch.OS specific functions
const loadChosApplications = async () => {
    try {
        const response = await apiRequest('/applications?status=In Progress');
        // Implementation for Ch.OS application management
        console.log('Ch.OS applications loaded:', response.data);
    } catch (error) {
        console.error('Error loading Ch.OS applications:', error);
    }
};

const showChosTab = (tab) => {
    // Implementation for Ch.OS tab switching
    console.log('Showing Ch.OS tab:', tab);
};

// ACM specific functions
const loadAcmApplications = async () => {
    try {
        const response = await apiRequest('/applications');
        // Implementation for ACM application management
        console.log('ACM applications loaded:', response.data);
    } catch (error) {
        console.error('Error loading ACM applications:', error);
    }
};

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
});