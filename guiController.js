import GUI from 'lil-gui';

export default class BilliardGUI {
    constructor() {
        this.gui = new GUI({ title: '🎱 تحكم الفيزياء', width: 240 });
        
        this.gui.domElement.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.stopPropagation();
                e.preventDefault();
            }
        });

        this.params = {
            gravity: 9.81,
            friction: 0.04, 
            ballMass: 0.17, 
            power: 4.5,
        };

        this.liveData = {
            speed: 0,
            ballsRemaining: 16,
        };

        this.setupGUI();
        this.applyCustomStyle();
    }

applyCustomStyle() {
        const style = document.createElement('style');
        style.textContent = `
            .lil-gui.root {
                font-family: 'Segoe UI', Tahoma, sans-serif !important;
                border-radius: 12px !important;
                overflow: hidden;
                box-shadow: 0 8px 32px rgba(0,0,0,0.5) !important;
                background: rgba(20, 30, 40, 0.9) !important;
                backdrop-filter: blur(12px);
                color: #e0e0e0 !important;
                border: 1px solid rgba(255,255,255,0.1);
                position: fixed !important;
                top: 20px !important;
                right: 15px !important;
                z-index: 9999;
            }
            
            .lil-gui .title {
                background: linear-gradient(135deg, #1e3c5e, #2a5f8f) !important;
                color: #ffd966 !important;
                font-weight: bold;
                padding: 14px 10px !important;
                margin-bottom: 10px !important;
            }

            .lil-gui .controller {
                margin-bottom: 12px !important; 
                padding: 4px 0 !important;
            }
            
            /* التعديل الجوهري للفصل بين العناوين */
            .lil-gui .folder .title {
                background: rgba(30, 40, 55, 0.8) !important;
                border-left: 4px solid #ffaa00;
                padding: 10px !important;
                margin-top: 25px !important; 
                margin-bottom: 10px !important;
            }
            
            .lil-gui .name {
                color: #c0d0e0 !important;
                font-size: 13px !important;
                padding-right: 5px;
            }
            
            .lil-gui input[type=number] {
                background: #1a2a3a !important;
                color: #ffcc66 !important;
                border: 1px solid #335577 !important;
                padding: 4px !important;
            }
            
            .lil-gui .slider {
                background: #2a3a4a !important;
                height: 12px !important;
                margin-top: 5px !important;
            }
            
            .lil-gui .fill {
                background: #ffaa00 !important;
            }
        `;
        document.head.appendChild(style);
    }

    setupGUI() {
        const physFolder = this.gui.addFolder('⚙️ إعدادات الفيزياء');

        physFolder.add(this.params, 'gravity', 0, 50, 0.1)
            .name('🌍 الجاذبية')
            .onChange(v => this.onGravityChange?.(v));

        physFolder.add(this.params, 'friction', 0, 0.5, 0.005)
            .name('🛞 احتكاك الطاولة')
            .onChange(v => this.onFrictionChange?.(v));

        physFolder.add(this.params, 'ballMass', 0.05, 2.0, 0.01)
            .name('⚖️ كتلة الكرة')
            .onChange(v => this.onMassChange?.(v));

        physFolder.add(this.params, 'power', 1.0, 20.0, 0.05)
            .name('💥 قوة التسديد')
            .onChange(v => this.onPowerChange?.(v));

        physFolder.open();

        const liveFolder = this.gui.addFolder('📊 بيانات حية');
        
        this.speedController = liveFolder.add(this.liveData, 'speed')
            .name('🚀 السرعة (م/ث)')
            .listen();
            
        liveFolder.add(this.liveData, 'ballsRemaining')
            .name('🎱 الكرات المتبقية')
            .listen();
            
        liveFolder.open();
    }
    updateLiveData(speed, ballsRemaining) {
        this.liveData.speed = Math.max(0, speed); 
        this.liveData.ballsRemaining = ballsRemaining;
    }

    setCallbacks(callbacks) {
        this.onGravityChange = callbacks.onGravityChange;
        this.onFrictionChange = callbacks.onFrictionChange;
        this.onMassChange = callbacks.onMassChange;
        this.onPowerChange = callbacks.onPowerChange;

        this.onGravityChange?.(this.params.gravity);
        this.onFrictionChange?.(this.params.friction);
        this.onMassChange?.(this.params.ballMass);
        this.onPowerChange?.(this.params.power);
    }
}