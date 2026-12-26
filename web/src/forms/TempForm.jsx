import TempFields from './TempFields';
import {
    Grid,
} from "@mui/material";

const TempForm = (props) => {
    return (
        <Grid container spacing={2}>
            <Grid size="auto">
                <TempFields sensors={props.config} name="twout" />
            </Grid>
            <Grid size="auto">
                <TempFields sensors={props.config} name="tamb" />
            </Grid>
            <Grid size="auto">
                <TempFields sensors={props.config} name="twin" />
            </Grid>
        </Grid>
    )
};

export default TempForm;
