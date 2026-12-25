import React from 'react';

export type ModuleId =
    | 'home'
    | 'bulk-product-updater'
    | 'hr'
    | 'estimator'
    | 'sms'
    | 'whatsapp'
    | 'invitation';

export interface WorkspaceModuleMeta {
    id: ModuleId;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
}
