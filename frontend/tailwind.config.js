export default {
    content: ['./src/Components/{Contact,Footer,Chatbot}.jsx'],
    prefix: 'tw-',
    important: '.portfolio-public',
    corePlugins: { preflight: false },
    theme: {
        extend: {
            colors: { paper: 'var(--news-paper)', ink: 'var(--news-ink)', editorial: 'var(--news-accent)' },
            fontFamily: { editorial: ['var(--news-serif)'], metadata: ['var(--news-mono)'] },
        },
    },
}
