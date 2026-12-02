import { wesbiteDomainName } from "../../Glob_Functions/GlobalFunction";
import { CommonAPI } from "../CommonAPI/CommonAPI";
import { normalizeMobileToken } from "../../mobileAuth";

export const WebLoginWithMobileToken = async (ismobiletoke) => {
    const mobileToken = normalizeMobileToken(ismobiletoke);
    if (!mobileToken) return undefined;

    let response
    const domainname = wesbiteDomainName;
    try {
        const combinedValue = JSON.stringify({
            userid: '', mobileno: '', pass: '', mobiletoken: mobileToken, FrontEnd_RegNo: '', domainname: domainname
        });
        const body = {
            "con": "{\"id\":\"\",\"mode\":\"WEBLOGINMOBILEAPPTOKEN\"}",
            "f": "WEBLOGINMOBILETOKEN (handleSubmit)",
            "p": combinedValue
        };
        response = await CommonAPI(body);

    } catch (error) {
        console.error('Error:', error);
    }
    return response;

}
