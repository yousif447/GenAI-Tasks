const API_KEY = 'AIzaSyDbz8tN4XIi0MxWbjUPUR244qi9n46ayfU';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

// State management
let chatHistory = JSON.parse(localStorage.getItem('chatHistory') || '[]');
let currentChatId = Date.now();

// DOM Elements
const messageInput = document.querySelector('.message-input');
const chatBox = document.querySelector('.chat-box');
const sidebar = document.querySelector('.sidebar');

// Chat Management Functions
function createNewChat() {
    saveCurrentChat();
    currentChatId = Date.now();
    
    chatBox.innerHTML = `
        <div class="message">
            <div class="avatar">AI</div>
            <div class="message-content">Hello there 👋 How can I assist you today?</div>
        </div>
    `;
    
    updateSidebar();
}

function saveCurrentChat() {
    if (!chatBox.children.length) return;

    const messages = Array.from(chatBox.children).map(msg => ({
        role: msg.querySelector('.avatar').textContent === 'AI' ? 'ai' : 'user',
        content: msg.querySelector('.message-content').textContent
    }));

    const existingChatIndex = chatHistory.findIndex(chat => chat.id === currentChatId);
    const chatData = {
        id: currentChatId,
        title: messages[1]?.content.slice(0, 30) || 'New Chat',
        timestamp: new Date().toISOString(),
        messages
    };

    if (existingChatIndex !== -1) {
        chatHistory[existingChatIndex] = chatData;
    } else {
        chatHistory.unshift(chatData);
    }

    localStorage.setItem('chatHistory', JSON.stringify(chatHistory));
}

function updateSidebar() {
    // Clear existing chat buttons
    while (sidebar.children.length > 1) {
        sidebar.removeChild(sidebar.lastChild);
    }

    // Add chat history buttons
    chatHistory.forEach(chat => {
        const chatButton = document.createElement('button');
        chatButton.className = 'chat-button';
        if (chat.id === currentChatId) {
            chatButton.classList.add('active');
        }

        const date = new Date(chat.timestamp);
        const formattedDate = date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        });

        chatButton.innerHTML = `
            <div class="chat-info">
                <span class="chat-title">${chat.title}</span>
                <span class="chat-date">${formattedDate}</span>
            </div>
        `;
        
        chatButton.onclick = () => loadChat(chat);
        sidebar.appendChild(chatButton);
    });
}

function loadChat(chat) {
    saveCurrentChat();
    currentChatId = chat.id;
    chatBox.innerHTML = '';
    
    chat.messages.forEach(msg => {
        addMessageToChat(msg.role, msg.content);
    });

    updateSidebar();
}

// Message Handling Functions
async function handleSubmit() {
    const userInput = messageInput.value.trim();
    if (!userInput) return;

    messageInput.value = '';
    addMessageToChat('user', userInput);

    try {
        const response = await generateContent(userInput);
        addMessageToChat('ai', response);
        saveCurrentChat();
        updateSidebar();
    } catch (error) {
        console.error('Error:', error);
        addMessageToChat('ai', 'Sorry, I encountered an error. Please try again.');
    }
}

function addMessageToChat(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message';
    
    messageDiv.innerHTML = `
        <div class="avatar ${role === 'user' ? 'user-avatar' : ''}">${role === 'user' ? 'U' : 'AI'}</div>
        <div class="message-content">${content}</div>
    `;
    
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// API Integration
async function generateContent(userInput) {
    try {
        const response = await fetch(`${API_URL}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: userInput
                    }]
                }],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 2048,
                }
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
    } catch (error) {
        console.error('Error:', error);
        throw error;
    }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    createNewChat();
    updateSidebar();
});

document.querySelector('.new-chat').addEventListener('click', createNewChat);

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
    }
});

// Auto-save when leaving the page
window.addEventListener('beforeunload', () => {
    saveCurrentChat();
});