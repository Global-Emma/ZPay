"use server";

import { ID } from "node-appwrite";
import { createAdminClient, createSessionClient } from "../appwrite";
import { cookies } from "next/headers";
import { encryptId, extractCustomerIdFromUrl, parseStringify } from "../utils";
import { CountryCode, ProcessorTokenCreateRequest, ProcessorTokenCreateRequestProcessorEnum, Products } from "plaid";
import { plaidClient } from "../plaid";
import { revalidatePath } from "next/cache";
import { addFundingSource, createDwollaCustomer } from "./dwolla.action";

export const signIn = async ({ email, password }: signInProps) => {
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

export const signUp = async ({ password, ...data }: SignUpParams) => {

  let newUserAccount;

  try {
    const { account, database } = await createAdminClient();

    newUserAccount = await account.create({
      userId: ID.unique(),
      email: data.email,
      password: password,
      name: `${data.firstName} ${data.lastName}`,
    });

    if (!newUserAccount) throw new Error("Failed to create user account")

    const dwollaCustomerUrl = await createDwollaCustomer({
      ...data,
      type: "personal"
    })

    if (!dwollaCustomerUrl) throw new Error("Failed to create Dwolla Customer")

    const dwollaCustomerId = extractCustomerIdFromUrl(dwollaCustomerUrl)

    const newUser = await database.createDocument(
      process.env.APPWRITE_DATABASE_ID!,
      process.env.APPWRITE_USER_TABLE_ID!,
      ID.unique(),
      {
        ...data,
        userId: newUserAccount.$id,
        dwollaCustomerId,
        dwollaCustomerUrl
      }
    )

    const session = await account.createEmailPasswordSession({
      email: data.email,
      password: password,
    });

    cookies().set("appwrite-session", session.secret, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure: true,
    });

    return parseStringify(newUser)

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

export const logOut = async () => {
  try {
    const { account } = await createSessionClient();

    await account.deleteSession("current");

    cookies().delete("appwrite-session");

  } catch (error) {
    console.error('Error', error);
  }
}

export const createLinkToken = async (user: User) => {
  try {
    const tokenParams = {
      user: {
        client_user_id: user.$id,
      },
      client_name: `${user.firstName} ${user.lastName}`,
      products: ["auth"] as Products[],
      language: "en",
      country_codes: ["US"] as CountryCode[],
    }

    const response = await plaidClient.linkTokenCreate(tokenParams);

    return parseStringify({ linkToken: response.data.link_token })

  } catch (error) {
    console.log("Error", error)
  }
}

export const createBankAccount = async ({
  userId,
  bankId,
  accountId,
  accessToken,
  fundingSourceUrl,
  sharableId,
}: createBankAccountProps) => {
  try {
    const { database } = await createAdminClient();
    const bankAccount = await database.createDocument(
      process.env.APPWRITE_USER_TABLE_ID!,
      process.env.APPWRITE_BANK_TABLE_ID!,
      ID.unique(),
      {
        userId,
        bankId,
        accountId,
        accessToken,
        fundingSourceUrl,
        sharableId
      }
    );

    return parseStringify(bankAccount)
  } catch (error) {
    console.error("Error creating bank account:", error);
  }
}

export const exchangePublicToken = async ({
  publicToken,
  user,
}: exchangePublicTokenProps) => {
  try {

    // exchange the public token for an access token and item id
    const response = await plaidClient.itemPublicTokenExchange({
      public_token: publicToken
    })

    const accessToken = response.data.access_token;
    const itemId = response.data.item_id

    // get account information using the access token
    const accountInformation = await plaidClient.accountsGet({
      access_token: accessToken
    });

    const accountData = accountInformation.data.accounts[0]

    // create a processor token for "dwolla" using the access token and account id
    const request: ProcessorTokenCreateRequest = {
      access_token: accessToken,
      account_id: accountData.account_id,
      processor: "dwolla" as ProcessorTokenCreateRequestProcessorEnum,
    }

    const processorTokenResponse = await plaidClient.processorTokenCreate(request)

    const processorToken = processorTokenResponse.data.processor_token;

    // Create a Funding Source URL for the Account Using the Processor Token and Dwolla Customer ID and the bank name
    const fundingSourceUrl = await addFundingSource({
      dwollaCustomerId: user.dwollaCustomerId,
      processorToken,
      bankName: accountData.name
    });

    // If funding source url is null or undefined, throw an error
    if (!fundingSourceUrl) {
      throw new Error("Failed to add funding source")
    }

    // Create a bank account in the database with the access token, item id, account id, funding source url and sharable id which is an encrypted version of the account id
    await createBankAccount({
      userId: user.$id,
      bankId: itemId,
      accountId: accountData.account_id,
      accessToken,
      fundingSourceUrl,
      sharableId: encryptId(accountData.account_id)
    })

    revalidatePath("/");

    return parseStringify({
      publicTokenExchange: "complete"
    })

  } catch (error) {
    console.error('Error Occured While Creating Exchange Token', error)
  }
}