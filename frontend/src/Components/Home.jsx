import Hero from './Hero.jsx'
import Projects from './Project.jsx'
import TechStack from './TechStack.jsx'
import { Quests, Trophies, SaveFile } from './RecordSection.jsx'
import Contact from './Contact.jsx'
import Footer from './Footer.jsx'
import './Home.css'
import './ArcadeStages.css'

export default function Home() {
    return <>
        <main id="news-main" tabIndex={-1}>
            <Hero /><Projects /><Quests /><TechStack /><Trophies /><SaveFile />
            <Contact section={{id:'contact',label:'Contact',numeral:'VII'}} />
        </main>
        <Footer />
    </>
}
