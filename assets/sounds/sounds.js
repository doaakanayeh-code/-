// sounds.js
// تعريف الأصوات الثلاثة باستخدام Howler
export const sounds = {
    pocket: new Howl({ src: ['./assets/sounds/pocketHit.wav'], volume: 0.6 }),
    ballHit: new Howl({ src: ['./assets/sounds/ballHit.wav'], volume: 0.5 }),
    cushionHit: new Howl({ src: ['./assets/sounds/cutHit.wav'], volume: 0.7 })
};

// دالة مساعدة لتشغيل الصوت مع تفادي التراكم (اختياري)
export function playSound(soundName) {
    if (sounds[soundName]) {
        sounds[soundName].play();
    }
}