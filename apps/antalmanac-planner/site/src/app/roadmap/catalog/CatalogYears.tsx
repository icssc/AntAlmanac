import './CatalogYears.scss';
import CheckIcon from '@mui/icons-material/Check';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import ModeEditIcon from '@mui/icons-material/ModeEdit';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { MenuItem, Select, Tooltip, IconButton } from '@mui/material';
import { SelectChangeEvent } from '@mui/material/Select';
import { FC, useState } from 'react';

import { getCatalogYearDefaults, formatCatalogYear } from '../../../helpers/courseRequirements';

interface CatalogYearsProps {
    catalogYear: string | null;
    tab: 'major' | 'minor';
    onChange: (newCatalogYear: string) => Promise<void>;
    disabled?: boolean;
}

const CatalogYears: FC<CatalogYearsProps> = ({ catalogYear, tab, onChange, disabled = false }) => {
    const { defaultCatalogYear, catalogYearOptions } = getCatalogYearDefaults();

    const [editing, setEditing] = useState(false);
    const [selected, setSelected] = useState(catalogYear ?? defaultCatalogYear);

    // Outside editing, follow the prop so a year loaded from the server replaces a cached one
    const selectedDisp = formatCatalogYear(editing ? selected : (catalogYear ?? defaultCatalogYear));

    const pressEditButton = () => {
        if (editing) {
            onChange(selected);
            setEditing(false);
        } else {
            setSelected(catalogYear ?? defaultCatalogYear);
            setEditing(true);
        }
    };

    const handleSelectChange = async (event: SelectChangeEvent) => {
        const newValue = event.target.value;
        setSelected(newValue);
        await onChange(newValue);
        setEditing(false);
    };

    return (
        <div className="catalog-years">
            {!editing && (
                <Tooltip
                    title={`The catalog year these requirements are from. Likely the year you entered UCI or declared this ${tab}.`}
                    placement="bottom-start"
                    slotProps={{
                        tooltip: { className: 'catalog-year-tooltip' },
                        popper: {
                            modifiers: [{ name: 'offset', options: { offset: [0, -8] } }],
                        },
                    }}
                    disableInteractive
                >
                    <span className="catalog-year-title">Catalog Year: {selectedDisp}</span>
                </Tooltip>
            )}
            {editing && (
                <>
                    <span className="catalog-year-title" id="catalog-year-select-label">
                        Catalog Year:
                    </span>
                    <Select
                        size="xsmall"
                        IconComponent={KeyboardArrowDownIcon}
                        labelId="catalog-year-select-label"
                        id="catalog-year-select"
                        value={selected}
                        onChange={handleSelectChange}
                    >
                        {catalogYearOptions.map((option) => (
                            <MenuItem key={option.value} value={option.value}>
                                {option.label}
                            </MenuItem>
                        ))}
                    </Select>
                </>
            )}
            <IconButton
                className={editing ? 'confirm-btn' : 'edit-btn'}
                onClick={pressEditButton}
                disabled={disabled}
                aria-label="Edit catalog year"
            >
                {editing ? <CheckIcon /> : <ModeEditIcon />}
            </IconButton>
        </div>
    );
};

interface CatalogYearWarningProps {
    catalogYear: string | null;
    fallback: string;
}

export const CatalogYearWarning: FC<CatalogYearWarningProps> = ({ catalogYear, fallback }) => {
    const { defaultCatalogYear } = getCatalogYearDefaults();

    return (
        <div className="catalog-year-warning">
            <WarningAmberIcon className="warning-icon" />
            <p className="catalog-year-warning-text">
                {formatCatalogYear(catalogYear ?? defaultCatalogYear)} requirements are not yet publicly available.
                Currently showing {formatCatalogYear(fallback)}.
            </p>
        </div>
    );
};

export default CatalogYears;
