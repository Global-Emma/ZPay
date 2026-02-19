"use client"
import Image from 'next/image'
import Link from 'next/link'
import React, { useState } from 'react'
import * as z from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import CustomInput from './CustomInput'
import { authFormSchema } from '@/lib/utils'
import { Loader } from 'lucide-react'
import { CardFooter } from './ui/card'
import { useRouter } from 'next/navigation'
import { signIn, signUp } from '@/lib/actions/user.actions'
import PlaidLink from './PlaidLink'

const AuthForm = ({ type }: { type: string }) => {
  const router = useRouter()
  const [user, setUser] = useState()
  const [isLoading, setIsLoading] = useState(false)
 

  const formSchema = authFormSchema(type)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    const userData = {
      firstName: data.firstName!,
      lastName: data.lastName!,
      email: data.email,
      address1: data.address1!,
      city: data.city!,
      state: data.state!,
      postalCode: data.postalCode!,
      dateOfBirth: data.dateOfBirth!,
      password: data.password,
      ssn: data.ssn!,
    }
    setIsLoading(true)
    try {
      // Signup with Appwrite and Create Plaid Token

      if (type === "sign-in") {
        const response = await signIn({
          email: data.email,
          password: data.password,
        });
        if(response){
          router.push("/")
        } 
      }

      if (type === "sign-up") {
        const newUser = await signUp(userData)
        setUser(newUser)
      }
    } catch (error) {
      console.log(error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="auth-form">
      <header className="flex flex-col gap-5 md:gap-8">
        <Link
          href="/"
          className=' flex cursor-pointer items-center gap-1'
        >
          <Image
            src="/icons/logo.svg"
            width={34}
            height={34}
            alt='zpay-logo'
          />

          <h1 className="text-26 font-ibm-plex-serif font-bold text-black-1">
            Zpay
          </h1>
        </Link>

        <div className="flex flex-col gap-1 md:gap-3">
          <h1 className='text-24 lg:text-36 font-semibold text-gray-900'>
            {user ? 'Link Account' : type === "sign-in" ? "Sign-In " : "Sign-Up"}

            <p className="text-16 font-normal text-gray-600">
              {user ? "Link your Account To Get started" : "Please Enter your Details to Continue"}
            </p>
          </h1>
        </div>
      </header>
      {user ? (
        <div className="flex flex-col gap-4">
          <PlaidLink user={user} variant={'primary'} />
        </div>
      ) : (
        <>
          <form id="form-rhf-demo" onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>

              {type === "sign-up" && (
                <>
                  <div className="flex gap-4">
                    <CustomInput
                      control={form.control}
                      name={'firstName'}
                      placeholder={"Enter Your First Name"}
                      label={"First Name"}
                    />

                    <CustomInput
                      control={form.control}
                      name={'lastName'}
                      placeholder={"Enter Your Last Name"}
                      label={"Last Name"}
                    />
                  </div>

                  <CustomInput
                    control={form.control}
                    name={'address1'}
                    placeholder={"Enter Your Specific Address"}
                    label={"Address"}
                  />

                  <CustomInput
                    control={form.control}
                    name={'city'}
                    placeholder={"Enter Your City"}
                    label={"City"}
                  />


                  <div className="flex gap-4">
                    <CustomInput
                      control={form.control}
                      name={'state'}
                      placeholder={"Example: Anambra"}
                      label={"State"}
                    />

                    <CustomInput
                      control={form.control}
                      name={'postalCode'}
                      placeholder={"Example: 420107"}
                      label={"postal Code"}
                    />
                  </div>

                  <div className="flex gap-4">
                    <CustomInput
                      control={form.control}
                      name={'dateOfBirth'}
                      placeholder={"YYYY-MM-DD"}
                      label={"Date of Birth"}
                    />

                    <CustomInput
                      control={form.control}
                      name={'ssn'}
                      placeholder={"1234"}
                      label={"SSN"}
                    />
                  </div>

                </>
              )}

              <CustomInput
                control={form.control}
                name={'email'}
                placeholder={"Enter Your Email"}
                label={"Email"}
              />

              <CustomInput
                control={form.control}
                name={'password'}
                placeholder={"Enter Your Password"}
                label={"Password"}
              />

              <Field orientation="horizontal">
                <Button type="button" variant="outline" onClick={() => form.reset()}>
                  Reset
                </Button>
                <Button className="form-btn" disabled={isLoading} type="submit" form="form-rhf-demo">
                  {isLoading ?
                    (
                      <>
                        <Loader
                          size={20}
                          className="animate-spin" /> &nbsp;
                        Loading...
                      </>
                    ) :
                    type === "sign-in" ? "Sign In" : "Sign Up"}
                </Button>
              </Field>

            </FieldGroup>
          </form>

          <footer className='flex justify-center gap-1'>
            <p className="text-14 font-normal text-gray-600">
              {type === "sign-in" ? "Don't have an account?" : "Already have an account"}
            </p>
            <Link
              href={type === "sign-in" ? "/sign-up" : "/sign-in"}
              className='form-link'
            >
              {type === "sign-in" ? "Sign Up" : "Sign In"}
            </Link>
          </footer>

        </>
      )}
    </section>
  )
}


export default AuthForm