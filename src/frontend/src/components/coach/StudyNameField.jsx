/**
 * FEAT-145: al escribir las primeras letras, ofrece estudios ya cargados.
 */
import { useEffect, useState } from 'react'
import { Autocomplete, TextField } from '@mui/material'
import { listCoachStudies } from '../../services/module07Service.js'
import { filterStudyNameSuggestions } from '../../utils/studyNameSuggestions.js'

let cachedStudyNames = []

export default function StudyNameField({
    value,
    onChange,
    label = 'Nombre del estudio',
    helperText = 'Si ya existe, elegilo de la lista para no crear otro parecido.',
    id,
    disabled = false,
    autoFocus = false,
    size = 'small',
    fullWidth = true,
    sx,
}) {
    const [names, setNames] = useState(cachedStudyNames)

    useEffect(() => {
        let cancelled = false
        listCoachStudies()
            .then((rows) => {
                const next = (rows || []).map((study) => study.study_name).filter(Boolean)
                cachedStudyNames = next
                if (!cancelled) setNames(next)
            })
            .catch(() => {
                if (!cancelled && cachedStudyNames.length === 0) setNames([])
            })
        return () => {
            cancelled = true
        }
    }, [])

    return (
        <Autocomplete
            freeSolo
            openOnFocus
            disabled={disabled}
            options={names}
            inputValue={value || ''}
            filterOptions={(options, state) => filterStudyNameSuggestions(options, state.inputValue)}
            onInputChange={(_event, next) => onChange(next)}
            renderInput={(params) => (
                <TextField
                    {...params}
                    id={id}
                    autoFocus={autoFocus}
                    size={size}
                    fullWidth={fullWidth}
                    label={label}
                    helperText={helperText}
                    sx={sx}
                />
            )}
        />
    )
}
