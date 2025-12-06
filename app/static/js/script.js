// Tab switching functionality
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
        // Remove active class from all tabs and content
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        // Add active class to clicked tab and corresponding content
        tab.classList.add('active');
        document.getElementById(tab.dataset.tab + '-tab').classList.add('active');
        
        // Clear result when switching tabs
        document.getElementById('result').classList.remove('show');
        document.getElementById('error').classList.remove('show');
    });
});

// File input handling
document.getElementById('code_file').addEventListener('change', function(e) {
    const fileName = e.target.files[0]?.name || '';
    const fileNameDisplay = document.getElementById('file-name');
    
    if (fileName) {
        fileNameDisplay.textContent = `✓ Selected: ${fileName}`;
        fileNameDisplay.style.color = '#1a73e8';
        fileNameDisplay.style.fontWeight = '500';
    } else {
        fileNameDisplay.textContent = '';
    }
});

// Drag and drop functionality
const fileLabel = document.querySelector('.file-input-label');
const fileInput = document.getElementById('code_file');

['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    fileLabel.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

['dragenter', 'dragover'].forEach(eventName => {
    fileLabel.addEventListener(eventName, () => {
        fileLabel.style.borderColor = '#1a73e8';
        fileLabel.style.background = 'rgba(26, 115, 232, 0.08)';
    }, false);
});

['dragleave', 'drop'].forEach(eventName => {
    fileLabel.addEventListener(eventName, () => {
        fileLabel.style.borderColor = '#dadce0';
        fileLabel.style.background = 'white';
    }, false);
});

fileLabel.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    
    if (files.length > 0) {
        fileInput.files = files;
        const event = new Event('change', { bubbles: true });
        fileInput.dispatchEvent(event);
    }
}, false);

// Form submission
document.getElementById('predict-form').addEventListener('submit', async function(e) {
    e.preventDefault();

    const formData = new FormData();
    const codeText = document.getElementById('code_text').value.trim();
    const codeFile = document.getElementById('code_file').files[0];
    const gitUrl = document.getElementById('git_url').value.trim();

    // Validate input
    if (!codeText && !codeFile && !gitUrl) {
        showError('Please provide code, upload a file, or enter a Git repository URL.');
        return;
    }

    // Append form data
    if (codeText) formData.append('code_text', codeText);
    if (codeFile) formData.append('code_file', codeFile);
    if (gitUrl) formData.append('git_url', gitUrl);

    // Show loader and hide previous results
    showLoader();
    hideResult();
    hideError();
    disableButtons();

    try {
        const response = await fetch('/predict', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.error) {
            throw new Error(data.error);
        }

        displayResults(data);
    } catch (err) {
        showError(err.message || 'An error occurred while analyzing the code. Please try again.');
    } finally {
        hideLoader();
        enableButtons();
    }
});

// Display results based on type
function displayResults(data) {
    const outputDiv = document.getElementById('risk-output');
    outputDiv.innerHTML = '';

    if (data.type === 'file_or_code') {
        displaySingleResult(data, outputDiv);
    } else if (data.type === 'git') {
        displayGitResults(data, outputDiv);
    }

    showResult();
}

// Display single file/code result
function displaySingleResult(data, container) {
    const riskClass = data.color;
    const riskHtml = `
        <div class="risk-card">
            <div class="risk-info">
                <div class="risk-badge ${riskClass}">${data.label}</div>
                <span style="color: #5f6368; font-size: 14px;">Risk Score</span>
            </div>
            <div class="risk-score ${riskClass}">${(data.risk_score * 100).toFixed(1)}%</div>
        </div>
    `;
    container.innerHTML = riskHtml;
}

// Display Git repository results
function displayGitResults(data, container) {
    const results = data.results;
    const sortedFiles = Object.entries(results).sort((a, b) => b[1] - a[1]);
    
    let html = '<div class="file-list">';
    
    if (sortedFiles.length === 0) {
        html += '<p style="color: #5f6368; padding: 20px; text-align: center;">No Python files found in the repository.</p>';
    } else {
        sortedFiles.forEach(([file, score]) => {
            const riskClass = score < 0.35 ? 'low' : (score < 0.65 ? 'medium' : 'high');
            html += `
                <div class="file-item">
                    <span class="file-path">${escapeHtml(file)}</span>
                    <span class="risk-score ${riskClass}">${(score * 100).toFixed(1)}%</span>
                </div>
            `;
        });
    }
    
    html += '</div>';
    container.innerHTML = html;
}

// Helper functions
function showLoader() {
    document.getElementById('loader').classList.add('show');
}

function hideLoader() {
    document.getElementById('loader').classList.remove('show');
}

function showResult() {
    document.getElementById('result').classList.add('show');
}

function hideResult() {
    document.getElementById('result').classList.remove('show');
}

function showError(message) {
    const errorDiv = document.getElementById('error');
    errorDiv.textContent = `⚠️ Error: ${message}`;
    errorDiv.classList.add('show');
}

function hideError() {
    document.getElementById('error').classList.remove('show');
}

function disableButtons() {
    document.querySelectorAll('.btn-primary').forEach(btn => {
        btn.disabled = true;
        btn.textContent = 'Analyzing...';
    });
}

function enableButtons() {
    document.querySelectorAll('.btn-primary').forEach(btn => {
        btn.disabled = false;
    });
    
    // Restore original button text
    const buttons = document.querySelectorAll('.btn-primary');
    buttons[0].textContent = 'Analyze Code';
    buttons[1].textContent = 'Analyze File';
    buttons[2].textContent = 'Analyze Repository';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Clear form when switching tabs
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
        // Clear inputs when switching tabs
        document.getElementById('code_text').value = '';
        document.getElementById('code_file').value = '';
        document.getElementById('git_url').value = '';
        document.getElementById('file-name').textContent = '';
    });
});