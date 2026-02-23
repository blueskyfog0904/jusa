/**
 * Parse birth date from various formats
 * Handles both ISO strings (1990-05-15T05:30:00.000Z) and YYYY-MM-DD format
 */
export function parseBirthDate(birthDate: string, birthTime?: string): Date {
    let year: number, month: number, day: number;
    
    if (typeof birthDate === 'string' && birthDate.includes('T')) {
        // ISO format: 1990-05-15T05:30:00.000Z
        const d = new Date(birthDate);
        year = d.getFullYear();
        month = d.getMonth() + 1;
        day = d.getDate();
    } else {
        // YYYY-MM-DD format
        const parts = birthDate.split('-').map(Number);
        year = parts[0];
        month = parts[1];
        day = parts[2];
    }

    let hour = 12, minute = 0;
    
    if (birthTime && birthTime !== 'unknown') {
        const [h, m] = birthTime.split(':').map(Number);
        hour = h || 12;
        minute = m || 0;
    }

    return new Date(year, month - 1, day, hour, minute);
}

/**
 * Validate that a Date object is valid
 */
export function isValidDate(date: Date): boolean {
    return !isNaN(date.getTime());
}
