const jwt = require('../lib/jwt');
const SECRET = 'hklhkjhjhjhhkh445hhhkhj';


exports.authMiddleWare = async (req, res, next) => {

    const authorization = req.get('Authorization');
    const usesBearer = /^Bearer\b/i.test(authorization || '');
    const bearerMatch = usesBearer && authorization.match(/^Bearer\s+(\S+)\s*$/i);

    if (usesBearer && !bearerMatch) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    const token = usesBearer ? bearerMatch[1] : req.cookies?.auth;

    if (!token) {
       // console.log('no token')
        return next();
    }


//todo verify token

    try {
        const decodedToken = await jwt.verify(token, SECRET);

        req.user = decodedToken;
        res.locals.isAuthenticatad = true;

        res.locals.user = decodedToken;

        next();

    } catch (err) {
        if (!usesBearer) {
            res.clearCookie('auth');
        }
        return res.status(401).json({ message: "Unauthorized" });
    }
};
exports.isAuth = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    next();

}

exports.isGuest = (req, res, next) => {
    if (req.user) {
        return res.redirect('/');
    }
    next();
}
