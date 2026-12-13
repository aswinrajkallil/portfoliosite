import { CONTACT_EMAIL } from '../../../shared/portfolio.mjs'
import resumeUrl from '../assets/Aswinraj_resume.pdf'

const heroDescription = 'Developed and contributed to the Nexus project over a period of 6 months, building features using the MERN stack. Collaborated on planning, implementation, testing, and deployment while gaining hands-on experience in full-stack development.'

export const fallbackSite = {
    settings: {
        heroTitle: 'Aswin Raj K C',
        heroSubtitle: 'MERN Stack Developer & Problem Solver',
        heroDescription,
        availability: true,
        email: CONTACT_EMAIL,
        socials: {
            github: 'https://github.com/aswinrajkallil',
            linkedin: 'https://www.linkedin.com/in/aswinrajkallil/',
        },
        resumeUrl,
        seo: {
            title: 'AswinRaj | MERN Stack Developer',
            description: '',
            ogImage: '',
        },
        footerName: 'Aswin Raj',
        footerTagline: 'MERN Stack Developer | React Enthusiast',
        copyrightText: 'c 2026 Aswin Raj. Built with React.',
        chatbotGreeting: "\u0007 Hi, I'm Buddhi.\n\u0007 I can answer questions about Aswin Raj K C.\n\u0007 Ask me about his projects, skills, education, or experience.",
        contactTitle: 'Get In Touch',
        contactDescription: 'Have a project in mind or just want to say hello? Feel free to reach out.',
        roadmapTitle: 'Developer Roadmap',
        roadmapDescription: 'My journey from React fundamentals to becoming a MERN Stack Developer.',
        techStackTitle: 'Tech Stack',
        connectTitle: 'Connect',
        technologiesTitle: 'Technologies I Work With',
        technologiesDescription: 'Building modern web applications using the MERN ecosystem.',
    },
    projects: [
        { title: 'E-Commerce App', slug: 'e-commerce-app', phase: 'Phase 5', status: 'planned', summary: 'Full-featured MERN e-commerce platform.', githubUrl: '', liveUrl: '', order: 0, published: true },
        { title: 'MERN Blog', slug: 'mern-blog', phase: 'Phase 4', status: 'planned', summary: 'Blog platform with authentication and CRUD operations.', githubUrl: '', liveUrl: '', order: 1, published: true },
        { title: 'Dashboard App', slug: 'dashboard-app', phase: 'Phase 3', status: 'planned', summary: 'Analytics dashboard with authentication and charts.', githubUrl: '', liveUrl: '', order: 2, published: true },
        { title: 'Portfolio Website', slug: 'portfolio', phase: 'Phase 2', status: 'completed', summary: 'Personal portfolio showcasing skills and projects.', githubUrl: 'https://github.com/aswinrajkallil/Portfolio', liveUrl: 'https://aswinraj.dev', order: 3, published: true },
        { title: 'GoalScore AI', slug: 'goalscore-ai', phase: 'Phase 2', status: 'completed', summary: 'AI-powered football analytics platform with live fixtures, match insights, statistics, and intelligent sports chat assistant.', githubUrl: 'https://github.com/aswinrajkallil/Goal_Score_AI', liveUrl: 'https://goalscore.aswinraj.dev', order: 4, published: true },
        { title: 'JAR AI', slug: 'jar-ai', phase: 'Phase 2', status: 'completed', summary: 'AI chatbot application built with React and Node.js, featuring conversational AI and real-time responses.', githubUrl: 'https://github.com/aswinrajkallil/jar-ai-assistant', liveUrl: 'https://jar.aswinraj.dev', order: 5, published: true },
        { title: 'Expense Tracker', slug: 'expense-tracker', phase: 'Phase 1', status: 'in-progress', summary: 'Track expenses with charts and reports.', githubUrl: '', liveUrl: '', order: 6, published: true },
        { title: 'GitHub Finder', slug: 'github-finder', phase: 'Phase 1', status: 'completed', summary: 'Search GitHub users and repositories.', githubUrl: 'https://github.com/aswinrajkallil/github-finder', liveUrl: 'https://devfinder.aswinraj.dev', order: 7, published: true },
        { title: 'Weather App', slug: 'weather-app', phase: 'Phase 1', status: 'completed', summary: 'Real-time weather forecasting application.', githubUrl: 'https://github.com/aswinrajkallil/weather-app', liveUrl: 'https://weather.aswinraj.dev', order: 8, published: true },
        { title: 'Notes App', slug: 'notes-app', phase: 'Phase 1', status: 'completed', summary: 'Create, edit and manage notes.', githubUrl: 'https://github.com/aswinrajkallil/note-app', liveUrl: 'https://notes.aswinraj.dev', order: 9, published: true },
        { title: 'Todo App', slug: 'todo-app', phase: 'Phase 1', status: 'completed', summary: 'Task management application.', githubUrl: 'https://github.com/aswinrajkallil/todo-app', liveUrl: 'https://todo.aswinraj.dev', order: 10, published: true },
    ],
    skills: [
        { name: 'HTML', group: 'Frontend', order: 0 },
        { name: 'CSS', group: 'Frontend', order: 1 },
        { name: 'JavaScript', group: 'Frontend', order: 2 },
        { name: 'React', group: 'Frontend', order: 3 },
        { name: 'Node.js', group: 'Backend', order: 4 },
        { name: 'Express.js', group: 'Backend', order: 5 },
        { name: 'MongoDB', group: 'Database', order: 6 },
    ],
    experience: [],
    education: [],
    certificates: [],
    profile: {
        name: 'Aswin Raj K C',
        title: 'MERN Stack Developer & Problem Solver',
        introduction: heroDescription,
        email: CONTACT_EMAIL,
        socialLinks: [
            'https://www.linkedin.com/in/aswinrajkallil/',
            'https://github.com/aswinrajkallil',
        ],
    },
}
