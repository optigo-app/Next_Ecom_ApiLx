"use client";
import {
    Box,
    Typography,
    Drawer,
    List,
    ListItem,
    ListItemButton,
    Radio,
    IconButton,
} from "@mui/material";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import CloseIcon from "@mui/icons-material/Close";
import { useState } from "react";

const CustomSelect = ({
    label,
    options = [],
    value,
    onChange,
    getOptionLabel = (opt) => opt?.label,
    getOptionValue = (opt) => opt?.value,
    placeholder = "Select",
    renderTrigger,
    renderOptionEnd,
}) => {
    const [open, setOpen] = useState(false);

    const handleSelect = (option) => {
        const val = getOptionValue(option);
        if (onChange) {
            onChange({ target: { value: val, name: label, option } });
        }
        setOpen(false);
    };

    // Find strictly, loosely, or fallback to first option if not found (matches native select behavior)
    let selectedOption = options?.find((opt) => {
        const optVal = getOptionValue(opt);
        return optVal === value || String(optVal) === String(value);
    });

    if (!selectedOption && options?.length > 0) {
        selectedOption = options[0];
    }

    return (
        <>
            {/* 🔹 Closed UI */}
            {renderTrigger ? (
                renderTrigger({
                    open: () => setOpen(true),
                    selectedOption,
                    selectedLabel: selectedOption ? getOptionLabel(selectedOption) : placeholder,
                })
            ) : (
                <Box
                    onClick={() => setOpen(true)}
                    sx={{
                        borderRadius: "6px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        backgroundColor: "#fff",
                        cursor: "pointer",
                    }}
                >
                    <Typography fontSize={14}>
                        {selectedOption
                            ? getOptionLabel(selectedOption)
                            : placeholder}
                    </Typography>

                    <KeyboardArrowDownIcon fontSize="small" />
                </Box>
            )}

            {/* 🔥 Drawer */}
            <Drawer
                anchor="bottom"
                open={open}
                onClose={() => setOpen(false)}
                sx={{ zIndex: (theme) => theme.zIndex.modal + 10 }}
                PaperProps={{
                    sx: {
                        borderTopLeftRadius: "20px",
                        borderTopRightRadius: "20px",
                        maxHeight: "75vh",
                        overflow: "visible",
                        mx: "auto",
                        width: "100%",
                    },
                }}
                slotProps={{ backdrop: { sx: { backgroundColor: "rgba(0,0,0,0.55)" } } }}
            >
                <IconButton
                    aria-label="Close"
                    onClick={() => setOpen(false)}
                    sx={{
                        position: "absolute",
                        top: -56,
                        left: "50%",
                        transform: "translateX(-50%)",
                        width: 44,
                        height: 44,
                        bgcolor: "#fff",
                        color: "#222",
                        boxShadow: 3,
                        "&:hover": { bgcolor: "#fff" },
                    }}
                >
                    <CloseIcon />
                </IconButton>
                <Box sx={{ px: 2.5, pt: 2.5, pb: 4, overflowY: "auto", borderRadius: "20px 20px 0 0" }}>
                    <Typography sx={{ mb: 1, fontSize: 13, color: "#777" }}>
                        {label || "Select"}
                    </Typography>

                    <List disablePadding>
                        {options?.map((opt, i) => {
                            const val = getOptionValue(opt);
                            const isSelected = selectedOption
                                ? getOptionValue(selectedOption) === val
                                : val === value;

                            return (
                                <ListItem key={i} disablePadding>
                                    <ListItemButton
                                        onClick={() => handleSelect(opt)}
                                        disableGutters
                                        sx={{ py: 1.5, gap: 2, "&:hover": { bgcolor: "transparent" } }}
                                    >
                                        <Radio
                                            checked={isSelected}
                                            tabIndex={-1}
                                            disableRipple
                                            sx={{
                                                p: 0,
                                                color: "#111",
                                                "&.Mui-checked": { color: "#9c27b0" },
                                                "& .MuiSvgIcon-root": { fontSize: 26 },
                                            }}
                                        />
                                        <Typography fontSize={15} sx={{ flex: 1 }}>
                                            {getOptionLabel(opt)}
                                        </Typography>
                                        {renderOptionEnd?.(opt)}
                                    </ListItemButton>
                                </ListItem>
                            );
                        })}
                    </List>
                </Box>
            </Drawer>
        </>
    );
};

export default CustomSelect;
