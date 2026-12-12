import { Link } from 'react-router-dom'
export function NotFound() { return <main className="error-page"><span className="eyebrow">404 · PAGE NOT FOUND</span><h1>Looks like this event moved.</h1><p>The page you’re looking for isn’t here.</p><Link className="primary-link" to="/events">Back to events</Link></main> }
