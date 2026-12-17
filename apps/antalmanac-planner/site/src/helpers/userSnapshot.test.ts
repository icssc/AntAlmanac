import { readUserSnapshot, writeUserSnapshot } from './userSnapshot';

beforeEach(() => localStorage.clear());

it('returns what was written for the same user', () => {
    writeUserSnapshot('selected-majors', 'a@uci.edu', { majors: [{ id: 'CS' }] });
    expect(readUserSnapshot('selected-majors', 'a@uci.edu', ['majors'])).toEqual({ majors: [{ id: 'CS' }] });
});

it("never returns another user's snapshot, and keeps each user's own", () => {
    writeUserSnapshot('selected-majors', 'a@uci.edu', { majors: [{ id: 'CS' }] });
    expect(readUserSnapshot('selected-majors', 'b@uci.edu', ['majors'])).toBeNull();

    writeUserSnapshot('selected-majors', 'b@uci.edu', { majors: [{ id: 'Math' }] });
    expect(readUserSnapshot('selected-majors', 'a@uci.edu', ['majors'])).toEqual({ majors: [{ id: 'CS' }] });
    expect(readUserSnapshot('selected-majors', 'b@uci.edu', ['majors'])).toEqual({ majors: [{ id: 'Math' }] });
});

it('keeps snapshots with different names apart', () => {
    writeUserSnapshot('selected-majors', 'a@uci.edu', { majors: [] });
    expect(readUserSnapshot('selected-minors', 'a@uci.edu', ['majors'])).toBeNull();
});

it('treats corrupt storage as no snapshot', () => {
    writeUserSnapshot('selected-majors', 'a@uci.edu', { majors: [{ id: 'CS' }] });
    expect(readUserSnapshot('selected-majors', 'a@uci.edu', ['majors'])).toEqual({ majors: [{ id: 'CS' }] });
    const [key] = Object.keys(localStorage);
    localStorage.setItem(key, '{not json');
    expect(readUserSnapshot('selected-majors', 'a@uci.edu', ['majors'])).toBeNull();
});

it('treats a snapshot missing an expected list as no snapshot', () => {
    writeUserSnapshot('selected-majors', 'a@uci.edu', { majors: [{ id: 'CS' }] });
    expect(readUserSnapshot('selected-majors', 'a@uci.edu', ['majors', 'saved'])).toBeNull();
});

it('treats a list with non-object entries as no snapshot', () => {
    writeUserSnapshot('selected-majors', 'a@uci.edu', { majors: [null] });
    expect(readUserSnapshot('selected-majors', 'a@uci.edu', ['majors'])).toBeNull();
});
