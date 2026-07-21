import { createTable } from './table.js';
import * as THREE from 'three';
import BilliardGUI from './guiController.js';

const loadingScreen = document.getElementById('loading-screen');
const progressBar = document.getElementById('progress-bar');
const mainMenu = document.getElementById('main-menu');
const gameContainer = document.getElementById('game-container');

let gameControls = null;
let isGameInitialized = false;
let guiInstance = null;

let scene = null;
let camera = null;
let renderer = null;
let animationFrameId = null;

let tableAmbientLight = null;
let tableDirectionalLight = null;

export function startLoading() {
    let progress = 0;
    
    const interval = setInterval(() => {
        progress += 2;
        if (progressBar) progressBar.style.width = progress + '%';
        
        if (progress >= 100) {
            clearInterval(interval);
            setTimeout(() => {
                if (loadingScreen) loadingScreen.style.display = 'none';
                if (mainMenu) mainMenu.style.display = 'flex';
                setupButtons();
            }, 400);
        }
    }, 20);
}

function setupButtons() {
    const startBtn = document.getElementById('start-btn');
    const settingsBtn = document.getElementById('settings-btn');
    const imageBtn = document.getElementById('image-btn');

    if (startBtn) {
        startBtn.onclick = null;
        startBtn.addEventListener('click', () => {
            if (isGameInitialized) return;
            isGameInitialized = true;
            if (mainMenu) mainMenu.style.display = 'none';
            
            if (gameContainer) {
                gameContainer.style.backgroundImage = 'none';
                gameContainer.style.backgroundColor = '#024264';
            }   
            initBackgroundScene();
            gameControls = createTable(scene, camera);
            
            window.engine = gameControls?.engine || gameControls;
            
            if (!guiInstance) {
                guiInstance = new BilliardGUI();
            }
            
            guiInstance.setCallbacks({
                onGravityChange: (val) => {
                    if (gameControls && gameControls.setGravity) {
                        gameControls.setGravity(val);
                    }
                },
                onFrictionChange: (val) => {
                    if (gameControls && gameControls.setFriction) {
                        gameControls.setFriction(val);
                    }
                },
                onMassChange: (val) => {
                    if (gameControls && gameControls.setBallMass) {
                        gameControls.setBallMass(val);
                    }
                },
                onPowerChange: (val) => {
                    window.currentSliderPower = val;
                    if (gameControls && gameControls.setStrikePower) {
                        gameControls.setStrikePower(val);
                    } else if (gameControls && gameControls.setPower) {
                        gameControls.setPower(val);
                    }
                }
            });

            function updateLiveStats() {
                if (!gameControls || !guiInstance) {
                    requestAnimationFrame(updateLiveStats);
                    return;
                }
                const speed = gameControls.getWhiteVelocity ? gameControls.getWhiteVelocity() : 0;
                const ballsRemaining = gameControls.getBallsCount ? gameControls.getBallsCount() : 16;
                guiInstance.updateLiveData(speed, ballsRemaining);
                
                requestAnimationFrame(updateLiveStats);
            }
            updateLiveStats();

            window.addEventListener('mousedown', (event) => {
                if (gameControls && gameControls.executeStrike) {
                    const angle = Math.atan2(event.clientY - window.innerHeight / 2, event.clientX - window.innerWidth / 2);
                    const power = window.currentSliderPower || 5;
                    gameControls.executeStrike(angle, power);
                }
            });
        });
    }

    if (settingsBtn) {
        settingsBtn.onclick = () => {
            alert('⚙️ الإعدادات: ميزة كتم وتشغيل الأصوات وخيارات دقة العرض قيد التطوير.');
        };
    }
    
    if (imageBtn) {
        imageBtn.onclick = () => {
            alert('📘 المساعدة: دليل دراسة التصادمات المرنة وحساب متجهات زوايا الضرب المساعدة.');
        };
    }
}

function initBackgroundScene() {
    const existingCanvas = document.getElementById('billiard-canvas');
    if (!existingCanvas) {
        return;
    }

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 12, 10);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ 
        canvas: existingCanvas, 
        antialias: true, 
        alpha: true,
        powerPreference: "high-performance"
    });

    renderer.setClearColor(0x000000, 0);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    tableAmbientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(tableAmbientLight);
    tableDirectionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    tableDirectionalLight.position.set(5, 15, 5);
    tableDirectionalLight.castShadow = true;
    tableDirectionalLight.shadow.mapSize.width = 2048;
    tableDirectionalLight.shadow.mapSize.height = 2048;
    tableDirectionalLight.shadow.camera.near = 0.5;
    tableDirectionalLight.shadow.camera.far = 25;
    scene.add(tableDirectionalLight);

    function animateGame() {
        animationFrameId = requestAnimationFrame(animateGame);
        if (gameControls && gameControls.update) {
            gameControls.update();
        }
        renderer.render(scene, camera);
    }
    animateGame();
    window.addEventListener('resize', onWindowResize);
}

function onWindowResize() {
    if (!camera || !renderer) return;
    
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

window.addEventListener('DOMContentLoaded', () => {
    startLoading();
});