export interface StepItem {
    number: number;
    label: string;
}

export interface StepIndicatorProps {
    steps: StepItem[];
    activeStep: number;
}

export function StepIndicator({ steps, activeStep }: StepIndicatorProps) {
    return (
        <div className="wpds-stepper" role="list" aria-label="Setup steps">
            {steps.map((step) => {
                const isDone = step.number < activeStep;
                const isActive = step.number === activeStep;
                const cls = isDone ? 'is-done' : isActive ? 'is-active' : '';
                return (
                    <div key={step.number} className={`wpds-step ${cls}`} role="listitem">
                        <span className="wpds-step-num">{isDone ? '✓' : step.number}</span>
                        <span>{step.label}</span>
                    </div>
                );
            })}
        </div>
    );
}
