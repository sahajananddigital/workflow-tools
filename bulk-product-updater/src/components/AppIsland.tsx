import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@wordpress/components/build-style/style.css';
import '../index.css';
import App from '../App';
import { AuthProvider } from '../features/auth/AuthContext';
import { BillingProvider } from '../features/billing/BillingContext';

const queryClient = new QueryClient();

export const AppIsland: React.FC = () => {
    return (
        <QueryClientProvider client={queryClient}>
            <BillingProvider>
                <AuthProvider>
                    <App />
                </AuthProvider>
            </BillingProvider>
        </QueryClientProvider>
    );
};

export default AppIsland;
