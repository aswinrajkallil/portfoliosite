let enabled = true
let context

function sound(notes) {
    if (!enabled || typeof window === 'undefined') return
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    context ??= new Audio()
    if (context.state === 'suspended') void context.resume().catch(() => {})
    for (const [wave, from, to, duration, volume, delay = 0] of notes) {
        const start = context.currentTime + delay
        const oscillator = context.createOscillator()
        const gain = context.createGain()
        oscillator.type = wave
        oscillator.frequency.setValueAtTime(from, start)
        oscillator.frequency.exponentialRampToValueAtTime(to, start + duration)
        gain.gain.setValueAtTime(volume, start)
        gain.gain.exponentialRampToValueAtTime(.0001, start + duration)
        oscillator.connect(gain).connect(context.destination)
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() }
        oscillator.start(start)
        oscillator.stop(start + duration)
    }
}

export const RetroSFX = {
    setEnabled(value) {
        enabled = Boolean(value)
        if (!enabled && context) {
            void context.close().catch(() => {})
            context = undefined
        }
    },
    click() { sound([['square', 640, 880, .045, .05]]) },
    laser() { sound([['square', 880, 220, .09, .06]]) },
    boom(big) { sound([['sawtooth', big ? 95 : 150, 32, big ? .28 : .16, .09]]) },
    blip() { sound([['square', 520, 780, .06, .05]]) },
    coin() { sound([['square', 987, 987, .08, .05], ['square', 1318, 1318, .18, .05, .075]]) },
    win() { sound([523, 659, 783, 1046].map((hz, i) => ['square', hz, hz, .14, .05, i * .09])) },
}
