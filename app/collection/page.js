import { Box } from '@mui/material'
import React from 'react'
import CollectionPage from '../theme/elvee.web/Collection/Collection'
import FgstoreMobileCollection from '../theme/fgstore.mapp/Collection/Collection'
import { getActiveTheme } from '@/app/(core)/lib/getActiveTheme'
import { themeMap } from '@/app/(core)/utils/ThemeMap'

const page = async () => {
    const theme = await getActiveTheme();
    if (themeMap[theme]?.page === "fgstore.mapp") return <FgstoreMobileCollection />;
    return (
        <Box>
            <CollectionPage />
        </Box>
    )
}

export default page
