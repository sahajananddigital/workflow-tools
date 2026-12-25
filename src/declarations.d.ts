declare module 'react-quill-new' {
    import React from 'react';

    export interface ReactQuillProps {
        theme?: string;
        modules?: Record<string, unknown>;
        formats?: string[];
        value?: string;
        defaultValue?: string;
        placeholder?: string;
        readOnly?: boolean;
        onChange?: (content: string, delta: unknown, source: string, editor: unknown) => void;
        style?: React.CSSProperties;
        className?: string;
        children?: React.ReactNode;
    }

    export default class ReactQuill extends React.Component<ReactQuillProps> {}
}

declare module 'sql.js' {
    export type BindParams = (string | number | null | Uint8Array)[];

    export interface Statement {
        bind(values?: BindParams): boolean;
        step(): boolean;
        getAsObject(): Record<string, unknown>;
        free(): boolean;
    }

    export interface ExecResult {
        columns: string[];
        values: (string | number | null | Uint8Array)[][];
    }

    export interface Database {
        exec(sql: string): ExecResult[];
        run(sql: string, params?: BindParams): Database;
        prepare(sql: string): Statement;
        export(): Uint8Array;
        close(): void;
    }

    export interface SqlJsStatic {
        Database: new (data?: ArrayLike<number> | Buffer | null) => Database;
    }

    export default function initSqlJs(config?: {
        locateFile?: (file: string) => string;
    }): Promise<SqlJsStatic>;
}
