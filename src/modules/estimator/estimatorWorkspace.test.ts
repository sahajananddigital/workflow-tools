import { beforeAll, describe, expect, it } from 'vitest';
import { sqliteWorkspace } from '../../db/sqliteWorkspace';

describe('Estimator SQLite workspace persistence', () => {
    beforeAll(async () => {
        await sqliteWorkspace.init();
    });

    it('creates, updates, adds features, and deletes projects in SQLite', () => {
        const id = sqliteWorkspace.addProject({
            name: 'Estimator Suite Test',
            client: 'Test Client',
            base_rate: 1200,
            volatility_buffer: 1.15,
            currency: 'INR',
            include_gst: true,
        });

        expect(id).toBeGreaterThan(0);
        const found = sqliteWorkspace.getProjects().find((p) => p.id === id);
        expect(found?.name).toBe('Estimator Suite Test');

        sqliteWorkspace.addFeature({
            project_id: id,
            name: 'Checkout Flow',
            hours: 12,
            multiplier: 1.2,
            phase: 'Development',
        });

        expect(sqliteWorkspace.getProjectFeatures(id)).toHaveLength(1);

        sqliteWorkspace.updateProject(id, { name: 'Updated Estimator Suite' });
        expect(sqliteWorkspace.getProjects().find((p) => p.id === id)?.name).toBe(
            'Updated Estimator Suite',
        );

        sqliteWorkspace.deleteProject(id);
        expect(sqliteWorkspace.getProjects().some((p) => p.id === id)).toBe(false);
        expect(sqliteWorkspace.getProjectFeatures(id)).toHaveLength(0);
    });
});
