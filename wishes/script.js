let interval;
const countdownContainer = document.getElementById('countdown-container');
const wishesContainer = document.getElementById('wishes-container');

// Made this globally available for the manual preview click
window.showWishesForce = function () {
    if (interval) clearInterval(interval);

    countdownContainer.classList.remove('visible');
    countdownContainer.classList.add('hidden');

    setTimeout(() => {
        wishesContainer.classList.remove('hidden');
        wishesContainer.classList.add('visible');
        fireConfetti();
        createBalloons(); // Start balloons
        initCandles();    // Init interactive candles

        // Clear title and start typing effect
        const titleElement = document.getElementById('wish-title');
        const msgElement = document.getElementById('wish-message');
        titleElement.innerHTML = '';
        titleElement.classList.add('typing-active');
        msgElement.classList.add('hidden-text'); // ensure hidden initially

        typeMessage("Happy Birthday Munthaj", titleElement, () => {
            // Fade in the message after typing is done
            titleElement.classList.remove('typing-active');
            msgElement.classList.remove('hidden-text');
        });
    }, 800); // Wait for fade out
};

document.addEventListener('DOMContentLoaded', () => {
    const giftBox = document.getElementById('gift-box');
    const giftMessage = document.getElementById('gift-message');

    // Target Date: March 1st of current year, at EXACTLY 00:00 (Midnight).
    const now = new Date();
    let targetYear = now.getFullYear();
    // Month is 0-indexed in JS. 2 = March.
    let targetDate = new Date(targetYear, 2, 1, 0, 0, 0);

    // If it's already past March 1st, look forward to next year.
    if (now.getMonth() > 2 || (now.getMonth() === 2 && now.getDate() > 1)) {
        targetYear++;
        targetDate = new Date(targetYear, 2, 1, 0, 0, 0);
    }

    // Handle gift box click
    giftBox.addEventListener('click', () => {
        if (giftBox.classList.contains('ready')) {
            // Animate box opening then show wishes
            giftBox.classList.add('open');
            setTimeout(() => {
                window.showWishesForce();
            }, 600);
        } else {
            // Shake effect if not ready
            giftBox.style.animation = 'none';
            void giftBox.offsetWidth; // trigger reflow
            giftBox.style.animation = 'shake 0.5s ease-in-out';

            giftMessage.innerText = "It's not time to open this yet...";
            setTimeout(() => {
                giftMessage.innerText = "Awaiting the special moment...";
            }, 2000);
        }
    });

    function updateCountdown() {
        if (!giftBox) return; // if DOM not fully ready

        const currentTime = new Date();
        const diff = targetDate - currentTime;

        if (diff <= 0) {
            clearInterval(interval);
            giftBox.classList.add('ready');
            giftMessage.classList.add('ready-text');
            giftMessage.innerHTML = "It's time! <br><strong>Click to open your gift!</strong>";
            return;
        }
    }

    // Start countdown checking
    interval = setInterval(updateCountdown, 1000);
    updateCountdown();

    const celebrateBtn = document.getElementById('celebrate-btn');
    if (celebrateBtn) {
        celebrateBtn.addEventListener('click', () => {
            fireConfetti();
            // Clear old balloons and recreate them
            document.getElementById('balloons-container').innerHTML = '';
            createBalloons();
            // Re-ignite candles
            initCandles();

            // Re-trigger typing effect
            const titleElement = document.getElementById('wish-title');
            const msgElement = document.getElementById('wish-message');
            titleElement.innerHTML = '';
            titleElement.classList.add('typing-active');
            msgElement.classList.add('hidden-text'); // hide again to reset fade

            typeMessage("Happy Birthday Munthaj", titleElement, () => {
                titleElement.classList.remove('typing-active');
                msgElement.classList.remove('hidden-text');
            });
        });
    }
});

let typingTimeout;

function typeMessage(text, element, callback) {
    element.innerHTML = ''; // Ensure it's empty
    let index = 0;

    // Clear any previous typing timeouts just in case
    if (typingTimeout) clearTimeout(typingTimeout);

    function typeChar() {
        if (index < text.length) {
            element.innerHTML += text.charAt(index);
            index++;
            typingTimeout = setTimeout(typeChar, 100); // Slower, more deliberate typing for title
        } else if (callback) {
            callback();
        }
    }

    // Start typing after a short delay
    typingTimeout = setTimeout(typeChar, 500);
}

function fireConfetti() {
    const duration = 15 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    function randomInRange(min, max) {
        return Math.random() * (max - min) + min;
    }

    const confettiInterval = setInterval(function () {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
            return clearInterval(confettiInterval);
        }

        const particleCount = 50 * (timeLeft / duration);
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } }));
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } }));
    }, 250);
}

// Interactivity for blowing out candles
function initCandles() {
    const flames = document.querySelectorAll('.flame');
    let extinguishedCount = 0;

    const blowOut = (flame) => {
        if (!flame.classList.contains('extinguished')) {
            flame.classList.add('extinguished');
            flame.style.opacity = '0';
            extinguishedCount++;

            // If all candles are blown out, surprising reward!
            if (extinguishedCount === flames.length) {
                setTimeout(() => {
                    fireConfetti();
                }, 500);
            }
        }
    };

    flames.forEach(flame => {
        // Reset just in case they click "Celebrate Again"
        flame.classList.remove('extinguished');
        flame.style.opacity = '1';

        // Blow out on click or touch
        flame.addEventListener('click', () => blowOut(flame));
        flame.addEventListener('touchstart', (e) => { e.preventDefault(); blowOut(flame); }, { passive: false });

        // Bonus: Blow out on mouse hover for a wind effect
        flame.addEventListener('mouseenter', () => blowOut(flame));
    });

    // Initialize the new microphone blow feature whenever candles are set up
    stopMic();
    initMicBlowFeature(flames, blowOut);
}

// Global state for Microphone feature
let micStream = null;
let audioContext = null;
let micInterval = null;

function stopMic() {
    if (micInterval) clearInterval(micInterval);
    if (micStream) {
        micStream.getTracks().forEach(track => track.stop());
    }
    if (audioContext && audioContext.state !== 'closed') {
        audioContext.close();
    }
}

function initMicBlowFeature(flames, blowOutCallback) {
    const micContainer = document.getElementById('mic-container');
    const micBtn = document.getElementById('mic-btn');
    const micInstruction = document.getElementById('mic-instruction');

    if (!micContainer) return;

    // Reset UI state for newly lit candles
    micContainer.classList.remove('hidden');
    micContainer.style.opacity = '1';
    micInstruction.innerText = "Make a wish and blow out your candles...";
    micBtn.style.display = 'inline-flex';
    micBtn.classList.remove('active');
    micBtn.innerHTML = '<span>🎤 Enable Microphone to Blow</span>';

    // Remove old event listeners to prevent duplicates if "Celebrate Again" is clicked
    const newBtn = micBtn.cloneNode(true);
    micBtn.parentNode.replaceChild(newBtn, micBtn);

    newBtn.addEventListener('click', async () => {
        try {
            micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const source = audioContext.createMediaStreamSource(micStream);
            const analyser = audioContext.createAnalyser();

            analyser.fftSize = 256;
            source.connect(analyser);
            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            newBtn.classList.add('active');
            newBtn.innerHTML = '<span>🎤 Listening for blow...</span>';
            micInstruction.innerText = "Blow directly into your microphone!";

            let blowTicks = 0;
            const BLOW_THRESHOLD = 130; // Threshold for loud low-frequency noise
            const REQUIRED_TICKS = 8; // Sustain it slightly

            micInterval = setInterval(() => {
                analyser.getByteFrequencyData(dataArray);
                let sum = 0;
                // Focus on lower bins. Wind/blowing is mostly low frequency noise
                for (let i = 0; i < 30; i++) {
                    sum += dataArray[i];
                }
                const average = sum / 30;

                if (average > BLOW_THRESHOLD) {
                    blowTicks++;
                    if (blowTicks >= REQUIRED_TICKS) {
                        // Success! Blow out all candles
                        stopMic();
                        flames.forEach(flame => {
                            if (!flame.classList.contains('extinguished')) {
                                blowOutCallback(flame);
                            }
                        });
                        micContainer.style.opacity = '0';
                        setTimeout(() => micContainer.classList.add('hidden'), 500);
                    }
                } else {
                    blowTicks = Math.max(0, blowTicks - 2); // Decay if not sustained
                }
            }, 50);

        } catch (err) {
            console.error("Microphone access denied or error:", err);
            micInstruction.innerText = "Tap the candles to blow them out.";
            newBtn.style.display = 'none';
        }
    });
}

// Floating balloons from the bottom
function createBalloons() {
    const balloonsContainer = document.getElementById('balloons-container');
    const colors = ['#ff4d6d', '#ff006e', '#8338ec', '#3a86ff', '#e0b1cb', '#ffd166', '#06d6a0'];

    // Create 15 balloons
    for (let i = 0; i < 15; i++) {
        setTimeout(() => {
            const balloon = document.createElement('div');
            balloon.classList.add('balloon');

            // Random properties
            const color = colors[Math.floor(Math.random() * colors.length)];
            const left = Math.random() * 90 + 5; // 5% to 95%
            const duration = Math.random() * 8 + 7; // 7s to 15s

            balloon.style.backgroundColor = color;
            balloon.style.left = `${left}%`;
            balloon.style.animationDuration = `${duration}s`;

            // Create a pseudo-tie using box-shadow instead
            balloon.style.boxShadow = `inset -10px -10px 20px rgba(0,0,0,0.1), inset 5px 5px 15px rgba(255,255,255,0.4), 0 0 10px ${color}`;

            balloonsContainer.appendChild(balloon);

            // Cleanup after animation finishes (max 15s)
            setTimeout(() => {
                balloon.remove();
            }, duration * 1000 + 1000);

        }, i * 300); // Stagger spawning
    }
}
