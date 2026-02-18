"use server";

import { ID } from "node-appwrite";
import { createAdminClient, createSessionClient } from "../appwrite";
import { cookies } from "next/headers";
import { parseStringify } from "../utils";

export const signIn = async ({email, password}:signInProps) => {
  try {
    const { account } = await createAdminClient();

    const response = await account.createEmailPasswordSession({
      email: email,
      password: password,
    });

    cookies().set("appwrite-session", response.secret, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure: true,
    });


    return parseStringify(response)
  } catch (error) {
    console.error('Error', error);
  }
}

export const signUp = async (data: SignUpParams) => {
  try {
    const { account } = await createAdminClient();

    const newUserAccount = await account.create({
      userId: ID.unique(),
      email: data.email,
      password: data.password,
      name: `${data.firstName} ${data.lastName}`,
    });

    const session = await account.createEmailPasswordSession({
      email: data.email,
      password: data.password,
    });

    cookies().set("appwrite-session", session.secret, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure: true,
    });

    return parseStringify(newUserAccount)

  } catch (error) {
    console.error('Error', error);
  }
}

// ... your initilization functions

export async function getLoggedInUser() {
  try {
    const { account } = await createSessionClient();
    return parseStringify(await account.get())
  } catch (error) {
    return null
  }
}

export const logOut = async()=>{
  try {
    const {account} = await createSessionClient();
    
    await account.deleteSession("current");

    cookies().delete("appwrite-session");

  } catch (error) {
    console.error('Error', error);
  }
}