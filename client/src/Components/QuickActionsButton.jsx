import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import MoreVertIcon from '@mui/icons-material/MoreVert'
import {IconButton, Menu, MenuItem} from "@mui/material"
import { useState } from 'react';

export default function QuickActionsButton({actions, vertical}) {
    const [actionMenuAnchor, setActionMenuAnchor] = useState(null)

    return (
        <>
            <IconButton onClick={(e) => setActionMenuAnchor(e.currentTarget)}>
                {!vertical && <MoreHorizIcon />}
                {vertical && <MoreVertIcon />}
            </IconButton>

            <Menu
                id="action-menu"
                anchorEl={actionMenuAnchor}
                open={Boolean(actionMenuAnchor)}
                onClose={() => setActionMenuAnchor(null)}
            >
                {actions.map((op, i) => (
                    <MenuItem 
                        href={op.url}
                        onClick={() => {
                            if(op.action)
                                op.action()
                            setActionMenuAnchor(null)
                        }}
                        key={i}
                    >
                        {op.label}
                    </MenuItem>
                ))}
            </Menu>
        </>
    )

}
