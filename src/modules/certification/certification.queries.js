// Expiry is worked out from the date on every read. The stored is_expired
// flag goes stale once the date passes, and older rows have it inverted (true
// for certifications that never expire).
const IS_EXPIRED = `COALESCE(expiration_date::date < CURRENT_DATE, false)`;

const CERT_COLUMNS = `
    _id, 
    name, 
    issuing_organization AS "issuingOrganization", 
    issue_date AS "issueDate", 
    expiration_date AS "expirationDate", 
    ${IS_EXPIRED} AS "isExpired", 
    credential_id AS "credentialId", 
    credential_url AS "credentialURL", 
    category, 
    skills, 
    user_id AS "userId", 
    created_at AS "createdAt", 
    updated_at AS "updatedAt"
`;

const _addCertification = () => {
    return `
        INSERT INTO certifications (
            name, 
            issuing_organization, 
            issue_date, 
            expiration_date, 
            is_expired, 
            credential_id, 
            credential_url, 
            category, 
            skills, 
            user_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING ${CERT_COLUMNS}
    `;
};

const _getCertificationsByUser = () => {
    return `
        SELECT ${CERT_COLUMNS}
        FROM certifications 
        WHERE user_id = $1 
        ORDER BY created_at DESC
    `;
};

const _updateCertification = () => {
    return `
        UPDATE certifications 
        SET 
            name = COALESCE($2, name),
            issuing_organization = COALESCE($3, issuing_organization),
            issue_date = $4,
            expiration_date = $5,
            is_expired = $6,
            credential_id = COALESCE($7, credential_id),
            credential_url = COALESCE($8, credential_url),
            category = COALESCE($9, category),
            skills = COALESCE($10, skills),
            updated_at = CURRENT_TIMESTAMP
        WHERE _id = $1
        RETURNING ${CERT_COLUMNS}
    `;
};

const _deleteCertification = () => {
    return `
        DELETE FROM certifications 
        WHERE _id = $1
        RETURNING ${CERT_COLUMNS}
    `;
};

const _getCertificationById = () => {
    return `
        SELECT ${CERT_COLUMNS}
        FROM certifications 
        WHERE _id = $1
    `;
};

const _getCertificationByIdAndUser = () => {
    return `
        SELECT ${CERT_COLUMNS}
        FROM certifications 
        WHERE _id = $1 AND user_id = $2
    `;
};

const _getExpiredCertifications = () => {
    return `
        SELECT ${CERT_COLUMNS}
        FROM certifications 
        WHERE user_id = $1 AND ${IS_EXPIRED}
        ORDER BY expiration_date DESC
    `;
};

const _getActiveCertifications = () => {
    return `
        SELECT ${CERT_COLUMNS}
        FROM certifications 
        WHERE user_id = $1 AND NOT ${IS_EXPIRED}
        ORDER BY created_at DESC
    `;
};

const _getCertificationsByCategory = () => {
    return `
        SELECT ${CERT_COLUMNS}
        FROM certifications 
        WHERE user_id = $1 AND category = $2
        ORDER BY created_at DESC
    `;
};

const _searchCertifications = () => {
    return `
        SELECT ${CERT_COLUMNS}
        FROM certifications 
        WHERE user_id = $1 AND (
            name ILIKE '%' || $2 || '%' OR 
            issuing_organization ILIKE '%' || $2 || '%' OR 
            category ILIKE '%' || $2 || '%'
        )
        ORDER BY created_at DESC
    `;
};

module.exports = {
    _addCertification,
    _getCertificationsByUser,
    _updateCertification,
    _deleteCertification,
    _getCertificationById,
    _getCertificationByIdAndUser,
    _getExpiredCertifications,
    _getActiveCertifications,
    _getCertificationsByCategory,
    _searchCertifications,
};