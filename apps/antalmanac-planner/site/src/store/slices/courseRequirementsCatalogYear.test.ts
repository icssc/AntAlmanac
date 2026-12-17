import { MajorProgram, MinorProgram, ProgramRequirement } from '@peterportal/types';

import reducer, {
    addMajor,
    addMinor,
    resetMajorCatalogYear,
    resetMinorCatalogYear,
    setMajorCatalogYear,
    setMajorSpecs,
    setMinorCatalogYear,
    setMinorRequirements,
    setRequirements,
    setSpecialization,
} from './courseRequirementsSlice';

const major = { id: 'BS-201', name: 'Computer Science' } as MajorProgram;
const minor = { id: 'MN-1', name: 'Minor' } as MinorProgram;
const spec = { id: 'SPEC', majorId: 'BS-201', name: 'Spec' };
const requirements = [{ label: 'Req' }] as ProgramRequirement[];

const majorLoaded = [
    addMajor(major),
    setMajorCatalogYear({ majorId: major.id, catalogYear: '20242025' }),
    setMajorSpecs({ majorId: major.id, specializations: [spec] }),
    setSpecialization({ majorId: major.id, specialization: spec }),
    setRequirements({ majorId: major.id, requirements }),
].reduce(reducer, reducer(undefined, { type: 'init' }));

const minorLoaded = [
    addMinor(minor),
    setMinorCatalogYear({ minorId: minor.id, catalogYear: '20242025' }),
    setMinorRequirements({ minorId: minor.id, requirements }),
].reduce(reducer, reducer(undefined, { type: 'init' }));

it('clears a major loaded for a different catalog year', () => {
    const [m] = reducer(
        majorLoaded,
        resetMajorCatalogYear({ majorId: major.id, catalogYear: '20252026' })
    ).selectedMajors;
    expect(m.catalogYear).toBe('20252026');
    expect(m.specializations).toEqual([]);
    expect(m.selectedSpec).toBeNull();
    expect(m.requirements).toEqual([]);
});

it('keeps a major loaded for the same catalog year', () => {
    const state = reducer(majorLoaded, resetMajorCatalogYear({ majorId: major.id, catalogYear: '20242025' }));
    expect(state.selectedMajors).toEqual(majorLoaded.selectedMajors);
});

it('clears a minor loaded for a different catalog year, and keeps one for the same year', () => {
    const changed = reducer(minorLoaded, resetMinorCatalogYear({ minorId: minor.id, catalogYear: '20252026' }));
    expect(changed.selectedMinors[0]).toMatchObject({ catalogYear: '20252026', requirements: [] });
    const same = reducer(minorLoaded, resetMinorCatalogYear({ minorId: minor.id, catalogYear: '20242025' }));
    expect(same.selectedMinors).toEqual(minorLoaded.selectedMinors);
});
