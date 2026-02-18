import React from 'react'
import { Control, Controller, FieldPath, FormProps } from 'react-hook-form'
import { Field, FieldError, FieldLabel } from './ui/field'
import { Input } from './ui/input'
import { authFormSchema } from '@/lib/utils'
import z from 'zod'

const formSchema = authFormSchema('sign-up')

interface CustomInputProps {
control: Control<z.infer<typeof formSchema>>, 
label: string, 
name: FieldPath<z.infer<typeof formSchema>>, 
placeholder: string
}
const CustomInput = ({control, label, name, placeholder}: CustomInputProps) => {

  
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <div className='form-item'>
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel className='form-label' htmlFor={`form-rhf-demo-${name}`}>
              {label}
            </FieldLabel>
            <div className='flex w-full flex-col'>
              <Input
                {...field}
                id={`form-rhf-demo-${name}`}
                aria-invalid={fieldState.invalid}
                placeholder={placeholder}
                autoComplete="off"
                className='input-class'
                type={name === 'password' ? 'password' : 'text'}
              />

              {fieldState.invalid && (
                <FieldError className='mt-2' errors={[fieldState.error]} />
              )}
            </div>
          </Field>
        </div>
      )}
    />
  )
}

export default CustomInput