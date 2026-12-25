import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { sqliteWorkspace } from './sqliteWorkspace';

interface SqliteContextType {
    ready: boolean;
    dbName: string;
    hasFileHandle: boolean;
    revision: number;
    openFile: () => Promise<{ success: boolean; name: string }>;
    openFileObject: (file: File) => Promise<{ success: boolean; name: string }>;
    createFile: () => Promise<{ success: boolean; name: string }>;
    saveFile: () => Promise<{ success: boolean; message?: string }>;
    downloadBackup: () => void;
}

const SqliteContext = createContext<SqliteContextType | undefined>(undefined);

export const SqliteProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [ready, setReady] = useState(sqliteWorkspace.isReady());
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        const unsub = sqliteWorkspace.subscribe(() => {
            setReady(sqliteWorkspace.isReady());
            setRevision((r) => r + 1);
        });
        void sqliteWorkspace.init();
        return unsub;
    }, []);

    return (
        <SqliteContext.Provider
            value={{
                ready,
                dbName: sqliteWorkspace.getDbName(),
                hasFileHandle: sqliteWorkspace.hasFileHandle(),
                revision,
                openFile: () => sqliteWorkspace.openDatabaseFile(),
                openFileObject: (file: File) => sqliteWorkspace.openDatabaseFromFileObject(file),
                createFile: () => sqliteWorkspace.createNewDatabaseFile(),
                saveFile: () => sqliteWorkspace.saveDatabase(),
                downloadBackup: () => sqliteWorkspace.downloadBackup(),
            }}
        >
            {children}
        </SqliteContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useSqlite = (): SqliteContextType => {
    const ctx = useContext(SqliteContext);
    if (!ctx) {
        return {
            ready: sqliteWorkspace.isReady(),
            dbName: sqliteWorkspace.getDbName(),
            hasFileHandle: sqliteWorkspace.hasFileHandle(),
            revision: 0,
            openFile: () => sqliteWorkspace.openDatabaseFile(),
            openFileObject: (file: File) => sqliteWorkspace.openDatabaseFromFileObject(file),
            createFile: () => sqliteWorkspace.createNewDatabaseFile(),
            saveFile: () => sqliteWorkspace.saveDatabase(),
            downloadBackup: () => sqliteWorkspace.downloadBackup(),
        };
    }
    return ctx;
};
