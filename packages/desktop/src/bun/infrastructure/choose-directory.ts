import { Utils } from 'electrobun/main'

export const chooseDirectory = async (): Promise<string | null> => {
  const directories = await Utils.openFileDialog({
    canChooseFiles: false,
    canChooseDirectory: true,
    allowsMultipleSelection: false,
  })

  return directories[0] ?? null
}
