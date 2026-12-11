import { useEffect, useRef } from 'react'
import './Cursor.css'

const interactive = 'a, button, input, textarea, select, label, dialog, [role="dialog"], [contenteditable="true"], .chatbot-window'

export default function Cursor() {
    const dot = useRef(null)

    useEffect(() => {
        const element = dot.current
        const page = element.parentElement
        const pointer = window.matchMedia('(hover: hover) and (pointer: fine)')
        function hide() {
            element.hidden = true
            page.classList.remove('has-custom-cursor')
        }
        function move(event) {
            if (!pointer.matches || event.pointerType !== 'mouse' || event.target.closest(interactive)) {
                hide()
                return
            }
            element.style.left = event.clientX + 'px'
            element.style.top = event.clientY + 'px'
            element.hidden = false
            page.classList.add('has-custom-cursor')
        }
        page.addEventListener('pointermove', move)
        page.addEventListener('pointerleave', hide)
        page.addEventListener('pointerdown', hide)
        window.addEventListener('blur', hide)
        pointer.addEventListener('change', hide)
        return () => {
            hide()
            page.removeEventListener('pointermove', move)
            page.removeEventListener('pointerleave', hide)
            page.removeEventListener('pointerdown', hide)
            window.removeEventListener('blur', hide)
            pointer.removeEventListener('change', hide)
        }
    }, [])

    return <div ref={dot} className="custom-cursor" hidden aria-hidden="true" />
}
