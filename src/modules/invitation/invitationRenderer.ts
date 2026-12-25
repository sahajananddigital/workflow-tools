export type InvitationTemplateId =
    | 'corporate-event'
    | 'celebration'
    | 'cultural-festival'
    | 'minimal-card';

export type InvitationSizeId = 'story' | 'square' | 'card';

export interface InvitationConfig {
    template: InvitationTemplateId;
    size: InvitationSizeId;
    accentColor: string;
    fontFamily: string;
    title: string;
    subtitle: string;
    date: string;
    time: string;
    host: string;
    venue: string;
    note: string;
    audience: string;
    customBgUrl: string | null;
}

export const INVITATION_TEMPLATES: Record<
    InvitationTemplateId,
    { label: string; accentColor: string; bgTint: string; defaults: Partial<InvitationConfig> }
> = {
    'corporate-event': {
        label: 'Conference / Business Seminar',
        accentColor: '#2563eb',
        bgTint: '#f8fafc',
        defaults: {
            title: 'Annual Innovation Summit 2026',
            subtitle: 'You are cordially invited to join our keynote & networking session',
            date: 'Saturday, 15 August 2026',
            time: '10:00 AM – 4:00 PM',
            host: 'Hosted by Sahajanand Digital',
            venue: 'Convention Center Hall B, SG Highway, Ahmedabad',
            note: 'Complimentary lunch and workshop materials included.',
            audience: 'Open to founders, engineers, and product teams.',
        },
    },
    celebration: {
        label: 'Wedding / Milestone Celebration',
        accentColor: '#991b1b',
        bgTint: '#fffbeb',
        defaults: {
            title: 'Together in Celebration',
            subtitle: 'Join us for an evening of joy, dinner, and celebration',
            date: 'Sunday, 22 November 2026',
            time: '7:00 PM onwards',
            host: 'The Patel & Shah Families',
            venue: 'Grand Courtyard Lawn, Ring Road',
            note: 'Dinner will be served at 8:30 PM.',
            audience: 'Warmly welcoming friends and family.',
        },
    },
    'cultural-festival': {
        label: 'Cultural / Community Gathering',
        accentColor: '#b45309',
        bgTint: '#fff7ed',
        defaults: {
            title: 'Community Cultural Evening',
            subtitle: 'An inspiring evening of music, blessings, and fellowship',
            date: 'Friday, 11 September 2026',
            time: '6:30 PM – 9:30 PM',
            host: 'Organized by Community Cultural Committee',
            venue: 'Main Auditorium, Civic Center',
            note: 'Please arrive 15 minutes prior to seating.',
            audience: 'All community members and families are welcome.',
        },
    },
    'minimal-card': {
        label: 'Minimalist Modern Invite',
        accentColor: '#111827',
        bgTint: '#ffffff',
        defaults: {
            title: 'Product Launch & Open House',
            subtitle: 'An exclusive preview of what we are building next',
            date: 'Thursday, 1 October 2026',
            time: '5:00 PM – 8:00 PM',
            host: 'Hosted by the Design & Engineering Team',
            venue: 'Studio 402, Tech Park',
            note: 'RSVP appreciated before 25 September.',
            audience: 'Invitees & guests.',
        },
    },
};

export const INVITATION_SIZES: Record<
    InvitationSizeId,
    { label: string; width: number; height: number }
> = {
    story: { label: 'Status / Story (1080 × 1920)', width: 1080, height: 1920 },
    square: { label: 'Social Post (1080 × 1080)', width: 1080, height: 1080 },
    card: { label: 'Printable Card (1200 × 1600)', width: 1200, height: 1600 },
};

const loadImage = (src: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
        img.src = src;
    });

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && current) {
            lines.push(current);
            current = word;
        } else {
            current = test;
        }
    }
    if (current) lines.push(current);
    return lines;
}

export async function renderInvitationCanvas(
    canvas: HTMLCanvasElement,
    config: InvitationConfig,
    fontFamily = 'Inter, sans-serif',
): Promise<void> {
    const size = INVITATION_SIZES[config.size];
    const preset = INVITATION_TEMPLATES[config.template];
    let width = size.width;
    let height = size.height;

    let bgImg: HTMLImageElement | null = null;
    if (config.customBgUrl) {
        bgImg = await loadImage(config.customBgUrl);
        width = bgImg.width || size.width;
        height = bgImg.height || size.height;
    }

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const accent = config.accentColor || preset.accentColor;

    if (bgImg) {
        ctx.drawImage(bgImg, 0, 0, width, height);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.fillRect(width * 0.08, height * 0.14, width * 0.84, height * 0.72);
    } else {
        ctx.fillStyle = preset.bgTint;
        ctx.fillRect(0, 0, width, height);

        // Outer ornamental frame
        ctx.strokeStyle = accent;
        ctx.lineWidth = 8;
        ctx.strokeRect(36, 36, width - 72, height - 72);

        ctx.strokeStyle = `${accent}55`;
        ctx.lineWidth = 2;
        ctx.strokeRect(52, 52, width - 104, height - 104);

        // Header banner
        ctx.fillStyle = accent;
        ctx.fillRect(36, 36, width - 72, Math.round(height * 0.11));
    }

    const centerX = width / 2;
    const maxTextWidth = width * 0.76;
    const scale = width / 1080;

    ctx.textAlign = 'center';

    // Top Tag
    ctx.fillStyle = bgImg ? accent : '#ffffff';
    ctx.font = `700 ${Math.round(26 * scale)}px ${fontFamily}`;
    ctx.fillText('YOU ARE INVITED', centerX, Math.round(height * 0.095));

    let cursorY = Math.round(height * 0.24);

    // Title
    ctx.fillStyle = '#111827';
    ctx.font = `700 ${Math.round(56 * scale)}px ${fontFamily}`;
    const titleLines = wrapLines(ctx, config.title || 'Event Invitation', maxTextWidth);
    for (const line of titleLines) {
        ctx.fillText(line, centerX, cursorY);
        cursorY += Math.round(68 * scale);
    }

    // Subtitle
    if (config.subtitle.trim()) {
        cursorY += Math.round(10 * scale);
        ctx.fillStyle = '#4b5563';
        ctx.font = `500 ${Math.round(28 * scale)}px ${fontFamily}`;
        const subLines = wrapLines(ctx, config.subtitle, maxTextWidth);
        for (const line of subLines) {
            ctx.fillText(line, centerX, cursorY);
            cursorY += Math.round(40 * scale);
        }
    }

    // Divider
    cursorY += Math.round(24 * scale);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX - 100 * scale, cursorY);
    ctx.lineTo(centerX + 100 * scale, cursorY);
    ctx.stroke();

    // Date & Time Pill
    cursorY += Math.round(64 * scale);
    ctx.fillStyle = accent;
    ctx.font = `700 ${Math.round(32 * scale)}px ${fontFamily}`;
    ctx.fillText(config.date || '', centerX, cursorY);

    cursorY += Math.round(46 * scale);
    ctx.fillStyle = '#1f2937';
    ctx.font = `600 ${Math.round(28 * scale)}px ${fontFamily}`;
    ctx.fillText(config.time || '', centerX, cursorY);

    // Host
    if (config.host.trim()) {
        cursorY += Math.round(70 * scale);
        ctx.fillStyle = '#111827';
        ctx.font = `700 ${Math.round(30 * scale)}px ${fontFamily}`;
        for (const line of wrapLines(ctx, config.host, maxTextWidth)) {
            ctx.fillText(line, centerX, cursorY);
            cursorY += Math.round(40 * scale);
        }
    }

    // Venue
    if (config.venue.trim()) {
        cursorY += Math.round(28 * scale);
        ctx.fillStyle = '#374151';
        ctx.font = `500 ${Math.round(26 * scale)}px ${fontFamily}`;
        for (const line of wrapLines(ctx, config.venue, maxTextWidth)) {
            ctx.fillText(line, centerX, cursorY);
            cursorY += Math.round(36 * scale);
        }
    }

    // Note & Audience footer
    if (config.note.trim()) {
        cursorY = Math.max(cursorY + Math.round(40 * scale), Math.round(height * 0.78));
        ctx.fillStyle = accent;
        ctx.font = `600 ${Math.round(24 * scale)}px ${fontFamily}`;
        for (const line of wrapLines(ctx, config.note, maxTextWidth)) {
            ctx.fillText(line, centerX, cursorY);
            cursorY += Math.round(34 * scale);
        }
    }

    if (config.audience.trim()) {
        ctx.fillStyle = '#6b7280';
        ctx.font = `500 ${Math.round(22 * scale)}px ${fontFamily}`;
        ctx.fillText(config.audience, centerX, Math.round(height * 0.91));
    }
}
