import { Spinner } from '@wordpress/components';
import { useAuth } from './features/auth/AuthContext';
import { LoginForm } from './features/auth/LoginForm';
import { Dashboard } from './features/spreadsheet/Dashboard';

function App() {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: '0.5rem' }}>
                <Spinner />
                <span>Loading...</span>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <LoginForm />;
    }

    return <Dashboard />;
}

export default App;
