import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { getMyPicture, uploadMyPicture } from '../api/meApi'
import { useAxios } from '../hooks/useAxios'
import { useObjectUrl } from '../hooks/useObjectUrl'
import { getErrorMessage } from '../utils/getErrorMessage'
import { Alert } from '../components/Alert'
import { Loading } from '../components/Loading'

const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp'] as const

const extensionOf = (fileName: string): string => fileName.split('.').pop()?.toLowerCase() ?? ''
const isAllowedImage = (file: File): boolean => ALLOWED_EXTENSIONS.some((extension) => extension === extensionOf(file.name))

/** V4: foto do usuário, com preview antes de enviar e checagem da extensão. */
export function PictureView() {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [isUploading, setIsUploading] = useState<boolean>(false)
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)
    const { data: currentPicture, error: loadError, isLoading, reload } = useAxios((signal) => getMyPicture(signal), [])

    const currentUrl = useObjectUrl(currentPicture)
    const previewUrl = useObjectUrl(selectedFile)

    const clearSelection = (): void => {
        setSelectedFile(null)

        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>): void => {
        const file = event.target.files?.[0] ?? null
        setErrorMessage(null)
        setSuccessMessage(null)

        if (file && !isAllowedImage(file)) {
            clearSelection()
            setErrorMessage(`Extensão inválida. Escolha ${ALLOWED_EXTENSIONS.join(', ')}.`)
            return
        }

        setSelectedFile(file)
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
        event.preventDefault()

        if (!selectedFile) {
            setErrorMessage('Escolha uma imagem primeiro.')
            return
        }

        setIsUploading(true)
        setErrorMessage(null)

        try {
            await uploadMyPicture(selectedFile)
            clearSelection()
            setSuccessMessage('Foto enviada!')
            reload()
        } catch (error: unknown) {
            setErrorMessage(getErrorMessage(error))
        } finally {
            setIsUploading(false)
        }
    }

    const handleCancel = (): void => {
        clearSelection()
        setErrorMessage(null)
    }

    return (
        <section className="card">
            <h1>Minha foto</h1>

            <div className="form-row">
                <div>
                    <h2>Atual</h2>
                    {isLoading && <Loading />}
                    <Alert kind="error" message={loadError} />
                    {!isLoading && currentUrl && <img className="avatar" src={currentUrl} alt="Sua foto atual" />}
                    {!isLoading && !loadError && !currentUrl && <p className="muted">Você ainda não tem foto.</p>}
                </div>

                <div>
                    <h2>Prévia</h2>
                    {previewUrl && <img className="avatar" src={previewUrl} alt="Prévia da nova foto" />}
                    {!previewUrl && <p className="muted">Escolha um arquivo para ver a prévia.</p>}
                </div>
            </div>

            <form onSubmit={handleSubmit}>
                <label className="field">
                    <span className="field-label">Imagem ({ALLOWED_EXTENSIONS.join(', ')})</span>
                    <input ref={fileInputRef} type="file" accept={ALLOWED_EXTENSIONS.map((extension) => `.${extension}`).join(',')} onChange={handleFileChange} />
                </label>

                <Alert kind="error" message={errorMessage} />
                <Alert kind="success" message={successMessage} />

                <div className="actions">
                    <button type="submit" className="button button-primary" disabled={isUploading || !selectedFile}>{isUploading ? 'Enviando...' : 'Enviar foto'}</button>
                    <button type="button" className="button" onClick={handleCancel} disabled={!selectedFile}>Cancelar</button>
                </div>
            </form>
        </section>
    )
}
