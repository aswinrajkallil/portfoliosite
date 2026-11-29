import {fileURLToPath} from 'node:url'
import express from 'express'
export const dashboard=express.static(fileURLToPath(new URL('../../admin/',import.meta.url)))
