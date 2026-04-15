/**
 * Lumina E-Commerce Logic
 */

const productGrid = document.getElementById('product-grid');
const filterBtns = document.querySelectorAll('.filter-btn');
const cartCountElement = document.querySelector('.cart-count');

let allProducts = [];
let cartCount = 0;

/**
 * Fetches products from FakeStoreAPI
 * @param {string} category 
 */
async function getProducts(category = 'all') {
    try {
        // Show skeleton loading if grid is empty
        if (productGrid.innerHTML === '') {
            showSkeletons();
        }

        const url = category === 'all' 
            ? 'https://fakestoreapi.com/products' 
            : `https://fakestoreapi.com/products/category/${category}`;

        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }

        const products = await response.json();
        allProducts = products;
        
        renderProducts(products);
    } catch (error) {
        console.error('Error fetching products:', error);
        productGrid.innerHTML = `
            <div class="error-msg">
                <p>Failed to load products. Please check your connection.</p>
                <button onclick="getProducts()" class="btn btn-primary">Try Again</button>
            </div>
        `;
    }
}

/**
 * Renders product objects into HTML cards
 * @param {Array} products 
 */
function renderProducts(products) {
    productGrid.innerHTML = '';

    if (products.length === 0) {
        productGrid.innerHTML = '<p>No products found.</p>';
        return;
    }

    products.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.setAttribute('data-aos', 'fade-up');
        
        card.innerHTML = `
            <div class="product-image-container">
                <img src="${product.image}" alt="${product.title}" class="product-image" loading="lazy">
            </div>
            <div class="product-info">
                <span class="product-category">${product.category}</span>
                <h3 class="product-title" title="${product.title}">${product.title}</h3>
                <div class="product-footer">
                    <span class="product-price">$${product.price.toFixed(2)}</span>
                    <button class="add-to-cart" onclick="addToCart(event)">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    </button>
                </div>
            </div>
        `;
        
        productGrid.appendChild(card);
    });
}

/**
 * Adds product to cart (simulated)
 */
function addToCart(event) {
    event.stopPropagation();
    cartCount++;
    cartCountElement.textContent = cartCount;
    
    // Simple visual feedback
    const btn = event.currentTarget;
    btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    btn.style.backgroundColor = 'var(--primary)';
    
    setTimeout(() => {
        btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>';
        btn.style.backgroundColor = 'var(--text-main)';
    }, 1500);
}

/**
 * Shows skeleton loading states
 */
function showSkeletons() {
    productGrid.innerHTML = Array(8).fill(0).map(() => '<div class="skeleton-card"></div>').join('');
}

// Event Listeners for Filtering
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Update UI
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const category = btn.getAttribute('data-category');
        
        // Show loading state while fetching
        productGrid.innerHTML = '';
        showSkeletons();
        
        // Fetch products
        getProducts(category);
    });
});

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    getProducts();
});

//////////////////////////////////////////////////////////////////
const chatHistory = [];
let conversationId = null;

function renderChatHistory() {
    const chatBox = document.getElementById("chat-box");
    if (!chatBox) {
        return;
    }

    chatBox.innerHTML = "";
    chatHistory.forEach((item) => {
        const row = document.createElement("div");
        row.className = `chat-row ${item.role}`;

        const bubble = document.createElement("div");
        bubble.className = "chat-bubble";
        bubble.textContent = item.content;

        row.appendChild(bubble);
        chatBox.appendChild(row);
    });
    chatBox.scrollTop = chatBox.scrollHeight;
}

async function sendMessage() {
    const input = document.getElementById("user-input");
    const modelSelect = document.getElementById("model");
    const toolToggle = document.getElementById("use-tools");
    const userText = input.value.trim();

    if (!userText) {
        return;
    }

    chatHistory.push({ role: "user", content: userText });
    renderChatHistory();

    try {
        setStatus("Thinking...");
        const res = await fetch("http://127.0.0.1:5000/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                message: userText,
                model: modelSelect.value,
                history: chatHistory,
                conversation_id: conversationId,
                use_tools: toolToggle ? toolToggle.checked : false,
            }),
        });

        const data = await res.json();
        if (!res.ok) {
            throw new Error(typeof data.error === "string" ? data.error : JSON.stringify(data.error));
        }

        conversationId = data.conversation_id || conversationId;
        chatHistory.push({ role: "assistant", content: data.reply || "No response" });
        renderChatHistory();
        setStatus(`Connected${data.used_model ? ` | ${data.used_model}` : ""}`);
    } catch (error) {
        chatHistory.push({ role: "assistant", content: `Error: ${error.message}` });
        renderChatHistory();
        console.error("Chat request failed:", error);
        setStatus("Request failed");
    }

    input.value = "";
    input.focus();
}

function resetChat() {
    chatHistory.length = 0;
    conversationId = null;
    renderChatHistory();
    setStatus("Chat reset");
}

function setStatus(text) {
    const statusLabel = document.getElementById("chat-status");
    if (statusLabel) {
        statusLabel.textContent = text;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const sendBtn = document.getElementById("send-btn");
    const resetBtn = document.getElementById("reset-chat-btn");
    const input = document.getElementById("user-input");

    if (sendBtn) {
        sendBtn.addEventListener("click", sendMessage);
    }
    if (resetBtn) {
        resetBtn.addEventListener("click", resetChat);
    }
    if (input) {
        input.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                sendMessage();
            }
        });
    }
    setStatus("Ready");
});