// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/// @title eHealthChain - Blockchain Medical Records
/// @notice Doctors add visits; patients consult their own history; admin manages doctors

contract EHealth {

    address public owner;

    struct Doctor {
        address addr;
        string name;
        string specialty;
        bool active;
    }

    struct Visit {
        uint256 timestamp;
        address doctor;
        string doctorName;
        string diagnosis;
        string prescription;
        string notes;
    }

    // Doctor registry
    mapping(address => Doctor) public doctors;
    address[] public doctorList;

    // Patient records: patient address => visits
    mapping(address => Visit[]) private patientRecords;

    // Doctor => list of patients they've seen
    mapping(address => address[]) private doctorPatients;
    mapping(address => mapping(address => bool)) private doctorHasSeenPatient;

    event DoctorRegistered(address indexed doctor, string name);
    event DoctorRevoked(address indexed doctor);
    event VisitAdded(address indexed patient, address indexed doctor, uint256 timestamp);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    modifier onlyDoctor() {
        require(doctors[msg.sender].active, "Only registered doctors");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    // ── Admin functions ────────────────────────────────────────────────────────

    function registerDoctor(address _doctor, string memory _name, string memory _specialty) external onlyOwner {
        if (!doctors[_doctor].active && doctors[_doctor].addr == address(0)) {
            doctorList.push(_doctor);
        }
        doctors[_doctor] = Doctor(_doctor, _name, _specialty, true);
        emit DoctorRegistered(_doctor, _name);
    }

    function revokeDoctor(address _doctor) external onlyOwner {
        doctors[_doctor].active = false;
        emit DoctorRevoked(_doctor);
    }

    function getDoctorList() external view onlyOwner returns (Doctor[] memory) {
        Doctor[] memory result = new Doctor[](doctorList.length);
        for (uint i = 0; i < doctorList.length; i++) {
            result[i] = doctors[doctorList[i]];
        }
        return result;
    }

    // ── Doctor functions ───────────────────────────────────────────────────────

    function addVisit(
        address _patient,
        string memory _diagnosis,
        string memory _prescription,
        string memory _notes
    ) external onlyDoctor {
        patientRecords[_patient].push(Visit({
            timestamp: block.timestamp,
            doctor: msg.sender,
            doctorName: doctors[msg.sender].name,
            diagnosis: _diagnosis,
            prescription: _prescription,
            notes: _notes
        }));

        if (!doctorHasSeenPatient[msg.sender][_patient]) {
            doctorPatients[msg.sender].push(_patient);
            doctorHasSeenPatient[msg.sender][_patient] = true;
        }

        emit VisitAdded(_patient, msg.sender, block.timestamp);
    }

    function getPatientHistory(address _patient) external view onlyDoctor returns (Visit[] memory) {
        return patientRecords[_patient];
    }

    function getMyPatients() external view onlyDoctor returns (address[] memory) {
        return doctorPatients[msg.sender];
    }

    // ── Patient functions ──────────────────────────────────────────────────────

    function getMyHistory() external view returns (Visit[] memory) {
        return patientRecords[msg.sender];
    }

    // ── Shared helpers ─────────────────────────────────────────────────────────

    function isOwner() external view returns (bool) { return msg.sender == owner; }
    function isDoctor(address _addr) external view returns (bool) { return doctors[_addr].active; }
    function getDoctor(address _addr) external view returns (Doctor memory) { return doctors[_addr]; }
    function getDoctorCount() external view returns (uint256) { return doctorList.length; }
}
