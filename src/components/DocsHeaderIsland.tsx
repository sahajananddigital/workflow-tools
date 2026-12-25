import React from 'react';
import '@wordpress/components/build-style/style.css';
import '../index.css';
import { SqliteProvider } from '../db/SqliteContext';
import { WorkspaceHeader } from './WorkspaceHeader';

export const DocsHeaderIsland: React.FC = () => {
    return (
        <SqliteProvider>
            <WorkspaceHeader activeModule="docs" />
        </SqliteProvider>
    );
};

export default DocsHeaderIsland;
