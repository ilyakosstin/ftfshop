import '../../index.css'
import { useForm, FormProvider } from 'react-hook-form'
import {useRef, useState} from 'react'
import { Link, Button, Alert, AlertTitle } from '@mui/material'

export function FormAlert({result}) {
    if(!result)
        return <></>
    
    else if(!result.muiAlert)
        return <span className="block">{result.value}</span>
    
    else if(result.muiAlert) {
        return (
            <Alert severity={result.muiAlert} color={result.muiAlert} variant='standard'>
                {result.title && <AlertTitle>{result.title}</AlertTitle>}
                {result.value}
            </Alert>
        )
    }

    return <></>
}

export function AwaitButton({activeButton, awaitingButton, originalOnClick, onClickRef}) {
    const [isAwaiting, setAwaiting] = useState(false)

    onClickRef.current = () => {
        setAwaiting(true)
        Promise.resolve(originalOnClick())
        .catch(() => {})
        .then(() => {
            setAwaiting(false)
        })
    }

    if (isAwaiting)
        return awaitingButton

    return activeButton
}

export function MUIAwaitButton({onClick, activeText, activeProps, awaitingText, awaitingProps}) {
    const onClickRef = useRef(() => {})
    const active = <Button {...activeProps} onClick={onClickRef.current}>{activeText}</Button>
    const awaiting = <Button {...activeProps} {...awaitingProps} disabled>{awaitingText ?? activeText}</Button>

    return (
        <AwaitButton
            activeButton={active}
            awaitingButton={awaiting}
            originalOnClick={onClick}
            onClickRef={onClickRef}
        />
    )
}


export default function Form({onSubmit, children, submitButtonLabel,
    hints, methodsRef, defaultValues, values, className, disableSubmitButton, additionalButtons}) {
        
        const methods = useForm({
            defaultValues,
            values
        })
        const [isSubmitEnabled, setSubmitEnabled] = useState(disableSubmitButton === true? false : true)
        const [result, setResult] = useState(null)

        const handledSubmit = methods.handleSubmit((data) => {
            return Promise.resolve(onSubmit(data))
            .then(r => {
                if(!r)
                    return
                else if(typeof r === 'string')
                    setResult({value: r, muiAlert: null})
                else {
                    setResult(r)
                    if (r.disableSubmit)
                        setSubmitEnabled(false)
                }
            })
        })

        if(methodsRef) {
            methodsRef.current = {
                ...methods,
                setResult,
                handledSubmit
            }
        }

        const buttons = [...additionalButtons??[]]

        if (isSubmitEnabled) {
            buttons.unshift(
                <MUIAwaitButton
                    activeProps={{type: 'submit', variant: 'contained'}}
                    activeText={submitButtonLabel ?? 'Отправить'}
                    awaitingText='Подождите...'
                    onClick={handledSubmit}
                />
            )
        }

        return (
                <FormProvider {...methods}>
                    <form
                        onSubmit={e => e.preventDefault()}
                        noValidate
                        className={className}
                    >
                        <div className="flex flex-col gap-3 items-start mb-3">
                                {children}
                        </div>

                        {hints && hints.length && (
                            <ul className="mb-3">
                                {hints.map((h, i) => (
                                    <li key={i}>
                                        <Link
                                            onClick={h.action}
                                            href={h.url ?? "#"}
                                            underline="hover"
                                        >
                                            {h.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}

                        <FormAlert result={result}/>

                        {buttons.length > 0 && (
                            <ul className="flex gap-1 mt-5">
                                {buttons.map((b, i) => <li key={i}>{b}</li>)}
                            </ul>
                        )}
                        
                    </form>
                </FormProvider>
        
            )
}
