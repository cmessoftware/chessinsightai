import React from 'react'
import { Alert } from '@mui/material'
import { fenErrorMessageEs } from '../../utils/parseFenInput.js'

/**
 * BUG-137: un FEN inválido no debe dejar la pantalla en negro.
 */
export default class CoachRenderErrorBoundary extends React.Component {
    constructor(props) {
        super(props)
        this.state = { error: null }
    }

    static getDerivedStateFromError(error) {
        return { error }
    }

    componentDidUpdate(prevProps) {
        if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
            this.setState({ error: null })
        }
    }

    render() {
        if (this.state.error) {
            const raw = this.state.error?.message || ''
            const message = /invalid fen/i.test(raw)
                ? fenErrorMessageEs(raw)
                : 'No se pudo mostrar el análisis de esta posición.'
            return (
                <Alert severity="error" sx={{ mt: 1 }}>
                    {message}
                </Alert>
            )
        }
        return this.props.children
    }
}
