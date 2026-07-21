import { createTable } from './table.js';
import * as THREE from 'three';
import BilliardGUI from './BilliardGUI.js';  

const loadingScreen = document.getElementById('loading-screen');
const progressBar = document.getElementById('progress-bar');
const mainMenu = document.getElementById('main-menu');
const gameContainer = document.getElementById('game-container');

let guiInstance = null;
let isGameStarted = false;

export function startLoading() {
    let progress = 0;
    const interval = setInterval(() => {
        progress += 1;
        if (progressBar) progressBar.style.width = progress + '%';
        if (progress >= 100) {
            clearInterval(interval);
            setTimeout(() => {
                if (loadingScreen) loadingScreen.style.display = 'none';
                if (mainMenu) mainMenu.style.display = 'flex';
                setupButtons();
            }, 500);
        }
    }, 20); 
}

function setupButtons() {
    const startBtn = document.getElementById('start-btn');
    const settingsBtn = document.getElementById('settings-btn');
    const imageBtn = document.getElementById('image-btn');

    if (startBtn) {
        startBtn.replaceWith(startBtn.cloneNode(true));
        const newStartBtn = document.getElementById('start-btn');

        newStartBtn.addEventListener('click', () => {
            if (isGameStarted) return; 
            isGameStarted = true;

            if (mainMenu) mainMenu.style.display = 'none';
            
            if (gameContainer) {
                gameContainer.style.backgroundImage = 'none';
                gameContainer.style.backgroundColor = '#024264';
            }
            
            createTable();
            
            if (!guiInstance) {
                guiInstance = new BilliardGUI();
            }
            
            guiInstance.setCallbacks({
                onGravityChange: (val) => console.log('Gravity updated to:', val),
                onFrictionChange: (val) => console.log('Table Friction updated to:', val),
                onMassChange: (val) => console.log('Ball Mass updated to:', val),
                onPowerChange: (val) => console.log('Cue Power updated to:', val)
            });
            
            function updateLoop() {
                const currentSpeed = 0; 
                const ballsRemaining = 16; 
                
                guiInstance.updateLiveData(currentSpeed, ballsRemaining);
                requestAnimationFrame(updateLoop);
            }
            updateLoop();
            initBackgroundScene();
        });
    }
    
    if (settingsBtn) {
        settingsBtn.onclick = () => {
            alert('الإعدادات قيد التطوير - سيتم ربط مصفوفة التحكم بالأصوات هنا.');
        };
    }
    if (imageBtn) {
        imageBtn.onclick = () => {
            alert('معرض الصور والمساعدة - قيد تجهيز لقطات محاذاة الضربات الفيزيائية.');
        };
    }
}

function initBackgroundScene() {
    const existingCanvas = document.getElementById('billiard-canvas');
    
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    
    const renderer = new THREE.WebGLRenderer({ 
        canvas: existingCanvas || undefined, 
        antialias: true, 
        alpha: true 
    });
    
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(window.innerWidth, window.innerHeight);
    
    if (!existingCanvas) {
        renderer.domElement.style.position = 'absolute';
        renderer.domElement.style.top = '0';
        renderer.domElement.style.left = '0';
        renderer.domElement.style.zIndex = '1'; 
        document.body.appendChild(renderer.domElement);
    }
    
    camera.position.z = 5;
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);
    
    function animate() {
        requestAnimationFrame(animate);
        renderer.render(scene, camera);
    }
    animate();
}