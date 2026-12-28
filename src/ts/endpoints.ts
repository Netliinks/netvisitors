// @filename: endpoints.ts

// Imports
import "./config.js"
import { SignIn } from "./login.js"
import { Endpoint, Request } from "./types.js"

// GENERAL URL
// ===================================================
export const NetliinkBase = (window.APP_CONFIG?.baseUrl ?? 'https://backend.netliinks.com:443/');
const NetliinksUrl = `${NetliinkBase}rest/entities/`;
// ===================================================

// TOOLS
// ===================================================
export let token = localStorage.getItem('access_token');
export const _userAgent = navigator.userAgent;
export const clientId = window.APP_CONFIG?.clientId ?? '';
export const clientSecret = window.APP_CONFIG?.clientSecret ?? '';
export const basicAuth = `Basic ${btoa(`${clientId}:${clientSecret}`)}`;
// ===================================================

// HEADERS
// ===================================================
let headers: Headers = new Headers()
headers.append('Authorization', `Bearer ${token}`)
//console.log(token)
headers.append('Content-Type', "application/json")
headers.append('Cookie', "JSESSIONID=CDD208A868EAABD1F523BB6F3C8946AF")
// ===================================================

// GET TOKEN
// ===================================================
/**
 *
 * @param mail is the username
 * @param password
 * @returns token
 */
export const getToken = async (mail: string, password: string): Endpoint => {
    const URL: string = `${NetliinkBase}oauth/token`

    const ReqOptions: {} = {
        method: 'POST',
        body: `grant_type=password&username=${mail}&password=${password}`,
        headers: {
            Accept: 'application/json',
            "User-agent": `${_userAgent}`,
            Authorization: basicAuth,
            "Content-Type": 'application/x-www-form-urlencoded',
            Cookie: "JSESSIONID=CDD208A868EAABD1F523BB6F3C8946AF",
        }
    }
    const res: Response = await fetch(URL, ReqOptions)
    return res.json()
}
// ===================================================

// GET USER INFORMATION
// ===================================================
/**
 *
 * @returns user information, type, business,
 * customers, guards and more
 */
export const getUserInfo = async (): Endpoint => {
    const userInfo: Request = {
        url: `${NetliinkBase}rest/userInfo?fetchPlan=full`,
        method: 'GET'
    }

    const options: {} = {
        method: userInfo.method,
        headers: headers,
        redirect: 'follow'
    }

    let userData = await fetch(userInfo.url, options)
        .then((req) => req.json())
    // .then((req) => {
    //     console.log(req)
    //     // if (req.error === 'invalid_token') {
    //     //     new SignIn().showLogin()
    //     // }
    // })

    return userData
}

// ===================================================

/**
 *
 * @param url
 *
 * @returns a specific data from url
 */
export const getData = async (url: RequestInfo): Endpoint => {
    let ReqOptions: {} = {
        method: 'GET',
        headers: headers,
        redirect: 'follow'
    }
    const res: Response = await fetch(url, ReqOptions)
    return await res.json()
        .catch(err => new SignIn().signOut())
}

/**
 *
 * @param entities name of a specific entity to get.
 *
 * @returns all content of a specific
 * entity (all bussines data for example).
 */
export const getEntitiesData = async (entities: string): Endpoint => {
    const URL: string = `${NetliinksUrl}${entities}?fetchPlan=full&sort=-createdDate`
    return await getData(URL)
}

/**
 *
 * @param entities name of a specific entity to search.
 * @param entity name of a specific entity to get.
 *
 * @returns all data of specified entity.
 */
export const getEntityData = async (entities: string, entity: string): Endpoint => {
    const URL: string = `${NetliinksUrl}${entities}/${entity}?fetchPlan=full&sort=-createdDate`
    return getData(URL)
}

export const getFilterEntityCount = async (entities: string, raw: any): Endpoint => {
    const req = {
        url: `${NetliinksUrl}${entities}/search/count`,
        method: 'POST'
    };
    const requestOptions: {} = {
        method: req.method,
        headers: headers,
        body: raw,
        redirect: 'follow'
    };
    const res = await fetch(req.url, requestOptions);
    return await res.json()
        .catch(err => new SignIn().signOut());
};

export const getFilterEntityData = async (entities: string, raw: any): Endpoint => {
    const req = {
        url: `${NetliinksUrl}${entities}/search`,
        method: 'POST'
    };
    const requestOptions: {} = {
        method: req.method,
        headers: headers,
        body: raw,
        redirect: 'follow'
    };
    const res = await fetch(req.url, requestOptions);
    return await res.json()
        .catch(err => new SignIn().signOut());
        //.catch(err => console.error('Error: ', err));
};

export const updateEntity = async (entities: string, entity: string, raw: any): Endpoint => {
    const URL: string = `${NetliinksUrl}${entities}/${entity}`
    const ReqOptions: any = {
        method: 'PUT',
        headers: headers,
        body: raw,
        redirect: 'follow'
    }
    await fetch(URL, ReqOptions)
        .then(res => res.json())
        .catch(err => console.error('Error: ', err))
}

export const deleteEntity = async (entities: string, entity: string): Endpoint => {
    const URL: string = `${NetliinksUrl}${entities}/${entity}?fetchPlan=full`
    const ReqOptions: any = {
        method: 'DELETE',
        headers: headers,
        redirect: 'follow'
    }
    await fetch(URL, ReqOptions)
        .then(res => res.json())
        .catch(err => console.error('Error:' + err))
}

export const registerEntity = async (raw: any, type: string): Endpoint => {
    const req: Request = {
        url: `${NetliinkBase}rest/entities/`,
        method: 'POST'
    }

    const requestOptions: {} = {
        method: req.method,
        headers: headers,
        body: raw,
        redirect: 'follow'
    };

    fetch(req.url + type, requestOptions)
        .then(res => res.json())
        .catch(err => console.error('Error:' + err))
}

export const filterEntities = async (user: any): Endpoint => { }

export const setPassword = async (raw: string): Endpoint => {
    const req: Request = {
        url: `${NetliinkBase}rest/services/UserServiceBean/updatePassword`,
        method: 'POST'
    }

    const requestOptions: {} = {
        method: req.method,
        headers: headers,
        body: raw,
        redirect: 'follow'
    };

    fetch(req.url, requestOptions)
        .then(response => response.json())
        .then(result => console.log(result))
        .catch(error => console.log('error', error));
}

export const setUserRole = async (raw: string): Endpoint => {
    const req: Request = {
        url: `${NetliinkBase}rest/services/UserServiceBean/assignRol`,
        method: 'POST'
    }

    const requestOptions: {} = {
        method: req.method,
        headers: headers,
        body: raw,
        redirect: 'follow'
    };

    fetch(req.url, requestOptions)
        .then(response => response.json())
        .then(result => console.log(result))
        .catch(error => console.log('error', error));
}

export const sendMail = async (raw: string): Endpoint => {
    const req = {
        url: `${NetliinkBase}rest/services/UserServiceBean/sendByEmailInfo`,
        method: 'POST'
    }

    const requestOptions: {} = {
        method: req.method,
        headers: headers,
        body: raw,
        redirect: 'follow'
    };

    fetch(req.url, requestOptions)
        .then(response => response.json())
        .then(result => console.log(result))
        .catch(error => console.log('error', error))
}

export const getFile = async (fileUrl: string): Endpoint => {
    const url: string = `${NetliinkBase}rest/files?fileRef=`

    const requestOptions: {} = {
        method: 'GET',
        headers: headers,
        redirect: 'follow'
    };

    const file = await fetch(url + fileUrl, requestOptions)
        .then((res) => res.blob())
        .then(blob => {
            let file = window.URL.createObjectURL(blob)
            return file
        })

    return file
}

export const setFile = async (file: File): Endpoint => {
    const url: string = `${NetliinkBase}rest/files?name=${file.name}`

    const requestOptions: {} = {
        method: 'POST',
        headers: {
            "Authorization": `Bearer ${token}`,
            "Cookie": "JSESSIONID=CDD208A868EAABD1F523BB6F3C8946AF",
            "Content-Disposition": 'form-data; name="file"; filename="cat.jpg"',
            'Content-Type': 'image/jpeg',
        },
        body: file
    };

    const res = await fetch(url, requestOptions)
        .then(response => response.json())
        .catch(err => alert(`Error subiendo archivo ${err}`));
    return res
}

export const postNotificationPush = async(data:any):Endpoint =>{
    let myHeaders: Headers = new Headers();

    myHeaders.append("Authorization", "key=AAAAQ1NOq3s:APA91bEXEqZ2ozsXg7JmQrOKqWPTPTQOSYqLmExWQsWB0LvA825JDiYisngPUOLXrJKgZpxN-v0i4fQw1G_ZbUgH41FVENrLV4bompTF_q8LxlN4jBdYPxut38fOa0nSCCOS6kGXHOUb");
    myHeaders.append("Content-Type", "application/json");

    let bodyNoti: string = data['body'];
    let contBody : number= bodyNoti.length;
    if(contBody>30){
        bodyNoti = bodyNoti.substring(0,20);
        bodyNoti = `${bodyNoti}...`;
    }
    let raw = JSON.stringify({
        "to": data['token'],
        "notification": {
            "title": `Notificación ${data['title']}`,
            "body":bodyNoti
        },
        "data":{
            "type": "tasks"
        }
    });

    var requestOptions : {} = {
        method: 'POST',
        headers: myHeaders,
        body: raw,
        redirect: 'follow'
    };

    fetch("https://fcm.googleapis.com/fcm/send", requestOptions)
    .then(response => response.text())
    .then(result => console.log(result))
    .catch(error => console.log('error', error));
}

export const deleteControllerEntity = async (id: any, path: any) => {
    const req = {
        url: `${NetliinkBase}rest/${path}/${id}`,
        method: 'DELETE'
    };
    const requestOptions: any = {
        method: req.method,
        headers: headers,
        redirect: 'follow'
    };
    const res = await fetch(req.url, requestOptions);
    if (!res.ok)
        throw new Error(`HTTP error! status: ${res.status}`);
    return res;
};

export const getGroupActiveMembers = async (search: string, offset: number, limit: number): Endpoint => {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    params.append('offset', offset.toString());
    params.append('limit', limit.toString());

    const url = `${NetliinkBase}rest/customer-groups/active-members/members?${params.toString()}`;
    return await getData(url);
};

export const getGroupController = async (): Endpoint => {
    const url = `${NetliinkBase}rest/customer-groups/validate-admin-controller`;
    return await getData(url);
};

export const getGroupControllerActive = async (): Endpoint => {
    const url = `${NetliinkBase}rest/customer-groups/active-members`;
    return await getData(url);
};

export const getReportLogo = async (businessId: string): Promise<any> => {
    const response = await fetch(`${NetliinkBase}rest/services/BusinessLogoBean/getReportLogo`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ businessId })
    });
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
};

export const saveReportLogo = async (logoBase64: string, businessId: string): Promise<any> => {
    const response = await fetch(`${NetliinkBase}rest/services/BusinessLogoBean/saveReportLogo`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ logoBase64, businessId })
    });
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
};

export const getDashboardMetrics = async (period: string = 'TODAY', customerId?: string, citadelId?: string, departmentId?: string): Promise<any> => {
    const params = new URLSearchParams();
    params.append('period', period);
    if (customerId) params.append('customerId', customerId);
    if (citadelId) params.append('citadelId', citadelId);
    if (departmentId) params.append('departmentId', departmentId);

    const url = `${NetliinkBase}rest/netvisitors/dashboard?${params.toString()}`;
    return await getData(url);
};

export const getActiveVisitors = async (
    customerId?: string,
    citadelId?: string,
    departmentId?: string,
    offset: number = 0,
    limit: number = 50,
    search?: string
): Promise<any> => {
    const params = new URLSearchParams();
    if (customerId) params.append('customerId', customerId);
    if (citadelId) params.append('citadelId', citadelId);
    if (departmentId) params.append('departmentId', departmentId);
    params.append('offset', offset.toString());
    params.append('limit', limit.toString());
    if (search && search.trim()) params.append('search', search.trim());

    const url = `${NetliinkBase}rest/netvisitors/dashboard/active-visitors?${params.toString()}`;
    return await getData(url);
};

export const getActiveVisitorsCount = async (
    customerId?: string,
    citadelId?: string,
    departmentId?: string,
    search?: string
): Promise<number> => {
    const params = new URLSearchParams();
    if (customerId) params.append('customerId', customerId);
    if (citadelId) params.append('citadelId', citadelId);
    if (departmentId) params.append('departmentId', departmentId);
    if (search && search.trim()) params.append('search', search.trim());

    const url = `${NetliinkBase}rest/netvisitors/dashboard/active-visitors/count?${params.toString()}`;
    const res = await getData(url);
    return typeof res === 'number' ? res : Number(res || 0);
};

export const getUnregisteredExitVisitors = async (
    customerId?: string,
    citadelId?: string,
    departmentId?: string,
    offset: number = 0,
    limit: number = 50,
    search?: string,
    period: string = 'TODAY'
): Promise<any> => {
    const params = new URLSearchParams();
    if (period) params.append('period', period);
    if (customerId) params.append('customerId', customerId);
    if (citadelId) params.append('citadelId', citadelId);
    if (departmentId) params.append('departmentId', departmentId);
    params.append('offset', offset.toString());
    params.append('limit', limit.toString());
    if (search && search.trim()) params.append('search', search.trim());

    const url = `${NetliinkBase}rest/netvisitors/dashboard/unregistered-exit-visitors?${params.toString()}`;
    return await getData(url);
};

export const getUnregisteredExitVisitorsCount = async (
    customerId?: string,
    citadelId?: string,
    departmentId?: string,
    search?: string,
    period: string = 'TODAY'
): Promise<number> => {
    const params = new URLSearchParams();
    if (period) params.append('period', period);
    if (customerId) params.append('customerId', customerId);
    if (citadelId) params.append('citadelId', citadelId);
    if (departmentId) params.append('departmentId', departmentId);
    if (search && search.trim()) params.append('search', search.trim());

    const url = `${NetliinkBase}rest/netvisitors/dashboard/unregistered-exit-visitors/count?${params.toString()}`;
    const res = await getData(url);
    return typeof res === 'number' ? res : Number(res || 0);
};