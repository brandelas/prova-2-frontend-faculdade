import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AuthForm } from '../components/AuthForm'
import '../../css/app.css'

const root = document.getElementById('root')

if (root) {
    createRoot(root).render(<StrictMode><AuthForm /></StrictMode>)
}
