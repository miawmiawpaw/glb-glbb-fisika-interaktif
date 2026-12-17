import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import NumberField from './NumberField.jsx'

afterEach(cleanup)

describe('NumberField', () => {
  it('membaca koma: ketik "2,5" -> onChange(2.5)', async () => {
    const onChange = vi.fn()
    render(<NumberField name="v" label="Kecepatan" symbol="v" unit="m/s" value={NaN} onChange={onChange} />)
    const input = screen.getByLabelText(/Kecepatan/)
    await userEvent.type(input, '2,5')
    expect(onChange).toHaveBeenLastCalledWith(2.5, '2,5')
    expect(input.value).toBe('2,5')
  })

  it('slider: teks di luar rentang/kosong tidak diubah, geser menulis ke kolom', () => {
    const onChange = vi.fn()
    render(<NumberField name="v" label="Kecepatan" symbol="v" unit="m/s" value={NaN} initialText="999" slider={[-30, 30, 0.5]} onChange={onChange} />)
    const input = screen.getByRole('textbox')
    const range = screen.getByRole('slider', { name: 'Geser kecepatan' })
    expect(input.value).toBe('999')
    expect(range.value).toBe('30')
    fireEvent.change(input, { target: { value: '' } })
    expect(input.value).toBe('')
    fireEvent.change(input, { target: { value: '2,5' } })
    expect(range.value).toBe('2.5')
    fireEvent.change(range, { target: { value: '7.5' } })
    expect(input.value).toBe('7,5')
    expect(onChange).toHaveBeenLastCalledWith(7.5, '7,5')
  })

  it('menampilkan error terhubung lewat aria-describedby', () => {
    render(<NumberField name="t" label="Waktu" symbol="t" unit="s" value={0} onChange={() => {}} error="Waktu harus lebih dari 0." />)
    const input = screen.getByLabelText(/Waktu/)
    expect(input.getAttribute('aria-invalid')).toBe('true')
    const msg = document.getElementById(input.getAttribute('aria-describedby').split(' ').find((id) => id.endsWith('-error')))
    expect(msg.textContent).toBe('Waktu harus lebih dari 0.')
  })
})
