import React from 'react';
import { WorkspaceHeader } from './WorkspaceHeader';
import type { ModuleId } from '../types/workspace';

interface WorkspaceShellProps {
    activeModule: ModuleId;
    onSelectModule: (id: ModuleId) => void;
    children: React.ReactNode;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
    activeModule,
    onSelectModule,
    children,
}) => {
    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--wpds-color-bg-surface-canvas)',
            }}
        >
            <WorkspaceHeader activeModule={activeModule} onSelectModule={onSelectModule} />
            <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
        </div>
    );
};
