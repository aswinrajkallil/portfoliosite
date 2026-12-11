import { lazy, Suspense, useEffect } from 'react'
import Home from './Components/Home.jsx'
import './App.css'
import NewspaperLayout from './Components/NewspaperLayout.jsx'
import { SiteProvider } from './data/SiteContext.jsx'

const AdminApp = lazy(() => import('./admin/AdminApp.jsx'))

const isAdminRoute = /^\/admin\/aswin(?:\/|$)/.test(window.location.pathname)

function AdminRoute() {
    useEffect(() => {
        let robots = document.querySelector('meta[name="robots"]')
        const created = !robots

        if (!robots) {
            robots = document.createElement('meta')
            robots.name = 'robots'
            document.head.appendChild(robots)
        }

        const previousContent = robots.content
        robots.content = 'noindex,nofollow'

        return () => {
            if (created) robots.remove()
            else robots.content = previousContent
        }
    }, [])

    return (
        <Suspense fallback={null}>
            <AdminApp />
        </Suspense>
    )
}

function PublicApp() {
    return (
        <SiteProvider>
            <NewspaperLayout>
                <Home />
            </NewspaperLayout>
        </SiteProvider>
    )
}

const App = () => {
    return isAdminRoute ? <AdminRoute /> : <PublicApp />
};

export default App;
